import { IJobRepository } from '../interfaces/IJobRepository';
import { Job } from '../entities/job';
import { ConfigService } from './ConfigService';
import { logger } from '../utils/logger';

export class JobService {
  constructor(
    private readonly jobRepo: IJobRepository,
    private readonly configService: ConfigService
  ) {}

  async enqueue(id: string, command: string, priority: number = 0, timeout: number | null = null, runAt: number | null = null): Promise<void> {
    const maxRetries = await this.configService.getMaxRetries();
    const now = Date.now();
    const job: Job = {
      id,
      command,
      state: 'pending',
      attempts: 0,
      maxRetries,
      priority,
      timeout,
      runAt,
      createdAt: now,
      updatedAt: now,
    };
    await this.jobRepo.create(job);
    logger.info(`Enqueued job ${id}`);
  }

  async claimNextJobs(workerId: string, limit: number = 1): Promise<Job[]> {
    return this.jobRepo.claimNextJobs(workerId, limit);
  }

  async completeJob(id: string, stdout: string, duration: number): Promise<void> {
    await this.jobRepo.updateState(id, 'completed', {
      stdout,
      duration,
      completedAt: Date.now()
    });
    logger.info(`Job ${id} completed successfully`);
  }

  async failJob(job: Job, stderr: string, duration: number): Promise<void> {
    const nextAttempts = job.attempts + 1;
    const maxRetries = job.maxRetries;
    const backoffBase = await this.configService.getBackoffBase();

    if (nextAttempts >= maxRetries) {
      // Move to Dead Letter Queue
      await this.jobRepo.updateState(job.id, 'dead', {
        stderr,
        lastError: 'Max retries exceeded',
        attempts: nextAttempts,
        duration,
      });
      logger.error(`Job ${job.id} moved to DLQ (dead) after ${nextAttempts} attempts`);
    } else {
      // Exponential backoff
      const delay = Math.pow(backoffBase, nextAttempts) * 1000;
      const nextRetryAt = Date.now() + delay;

      await this.jobRepo.updateState(job.id, 'failed', {
        stderr,
        lastError: `Failed attempt ${nextAttempts}`,
        attempts: nextAttempts,
        duration,
        nextRetryAt,
      });
      logger.warn(`Job ${job.id} failed (attempt ${nextAttempts}/${maxRetries}). Retrying at ${new Date(nextRetryAt).toISOString()}`);
    }
  }

  async listByState(state?: Job['state']): Promise<Job[]> {
    return this.jobRepo.listByState(state);
  }

  async getStats(): Promise<Record<string, number>> {
    return this.jobRepo.getStats();
  }

  async getById(id: string): Promise<Job | null> {
    return this.jobRepo.findById(id);
  }

  async recoverOrphanedJobs(): Promise<number> {
    const defaultTimeout = await this.configService.getDefaultTimeout();
    // Assuming if a job takes 2x the timeout, it's definitely orphaned
    const recovered = await this.jobRepo.recoverOrphanedJobs(defaultTimeout * 2);
    if (recovered > 0) {
      logger.info(`Recovered ${recovered} orphaned jobs back to pending state`);
    }
    return recovered;
  }
}
