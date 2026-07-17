import { spawn } from 'child_process';
import { randomUUID } from 'crypto';
import { jobService, workerService, configService } from '../services/index';
import { Job } from '../entities/job';
import { logger } from '../utils/logger';

export class WorkerEngine {
  private isRunning: boolean = false;
  private currentJobProcess: any = null;
  public readonly workerId: string;

  constructor() {
    this.workerId = `worker-${randomUUID().split('-')[0]}`;
  }

  async start(): Promise<void> {
    this.isRunning = true;
    await workerService.register(this.workerId);
    logger.info({ workerId: this.workerId }, 'Worker started polling');

    // Handle graceful shutdown
    const shutdown = async () => {
      logger.info({ workerId: this.workerId }, 'Received shutdown signal. Stopping gracefully...');
      this.isRunning = false;
      await workerService.setStatus(this.workerId, 'stopping');
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);

    while (this.isRunning) {
      try {
        await workerService.heartbeat(this.workerId);

        // Check if we were told to stop via DB
        const selfInfo = await workerService.getActiveWorkers().then(ws => ws.find(w => w.id === this.workerId));
        if (selfInfo?.status === 'stopping') {
          logger.info({ workerId: this.workerId }, 'Detected stop signal from database. Stopping gracefully...');
          this.isRunning = false;
          continue;
        }

        // Try to claim 1 job
        const claimed = await jobService.claimNextJobs(this.workerId, 1);
        
        if (claimed.length > 0) {
          await this.executeJob(claimed[0]);
        } else {
          // No jobs found, wait based on poll interval
          const pollInterval = await configService.getPollInterval();
          await new Promise((resolve) => setTimeout(resolve, pollInterval));
        }
      } catch (err) {
        logger.error({ err, workerId: this.workerId }, 'Worker encountered an error during polling cycle');
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }
    }

    await workerService.unregister(this.workerId);
    logger.info({ workerId: this.workerId }, 'Worker stopped successfully');
    process.exit(0);
  }

  private async executeJob(job: Job): Promise<void> {
    logger.info({ workerId: this.workerId, jobId: job.id, command: job.command }, 'Executing job');
    const startTime = Date.now();
    let stdout = '';
    let stderr = '';
    let timeoutHandle: NodeJS.Timeout | null = null;

    return new Promise((resolve) => {
      // Use bash or sh to execute the command string
      const shell = process.platform === 'win32' ? 'cmd.exe' : '/bin/sh';
      const args = process.platform === 'win32' ? ['/c', job.command] : ['-c', job.command];
      
      this.currentJobProcess = spawn(shell, args, { detached: false });

      if (job.timeout) {
        timeoutHandle = setTimeout(() => {
          logger.warn({ jobId: job.id }, `Job timeout (${job.timeout}ms) exceeded. Killing process.`);
          if (this.currentJobProcess) {
            this.currentJobProcess.kill('SIGKILL');
          }
        }, job.timeout);
      }

      this.currentJobProcess.stdout.on('data', (data: Buffer) => {
        stdout += data.toString();
      });

      this.currentJobProcess.stderr.on('data', (data: Buffer) => {
        stderr += data.toString();
      });

      this.currentJobProcess.on('close', async (code: number, signal: string) => {
        if (timeoutHandle) clearTimeout(timeoutHandle);
        this.currentJobProcess = null;
        
        const duration = Date.now() - startTime;
        
        if (code === 0) {
          await jobService.completeJob(job.id, stdout, duration);
        } else {
          const finalError = stderr || `Process exited with code ${code} (Signal: ${signal})`;
          await jobService.failJob(job, finalError, duration);
        }
        resolve();
      });

      this.currentJobProcess.on('error', async (err: Error) => {
        if (timeoutHandle) clearTimeout(timeoutHandle);
        this.currentJobProcess = null;
        const duration = Date.now() - startTime;
        await jobService.failJob(job, err.message, duration);
        resolve();
      });
    });
  }
}
