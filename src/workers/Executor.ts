import { spawn } from 'child_process';
import { Job } from '../models/types';
import { logger } from '../utils/logger';

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  durationMs: number;
}

export class Executor {
  async execute(job: Job): Promise<ExecutionResult> {
    const startTime = Date.now();
    logger.info(`Executing job ${job.id} -> ${job.command}`);

    return new Promise((resolve) => {
      // Use shell to execute command
      const child = spawn(job.command, { shell: true });

      let stdout = '';
      let stderr = '';

      child.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('error', (err) => {
        stderr += err.message;
        resolve({
          stdout,
          stderr,
          exitCode: 1,
          durationMs: Date.now() - startTime
        });
      });

      child.on('close', (code) => {
        resolve({
          stdout,
          stderr,
          exitCode: code,
          durationMs: Date.now() - startTime
        });
      });
    });
  }
}
