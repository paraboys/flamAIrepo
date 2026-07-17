import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { db } from '../src/database';
import { eq } from 'drizzle-orm';
import { jobs, config, workers } from '../src/database/schema';
import { jobService, workerService, configService } from '../src/services/index';
import { WorkerEngine } from '../src/workers/WorkerEngine';
import { runMigrations } from '../src/database/migrate';

describe('QueueCTL System Tests', () => {
  beforeAll(() => {
    runMigrations();
  });

  beforeEach(async () => {
    // Clean tables before each test
    await db.delete(jobs);
    await db.delete(config);
    await db.delete(workers);
  });

  it('should enqueue a job', async () => {
    await jobService.enqueue('test-1', 'echo "test"');
    
    const job = await jobService.getById('test-1');
    expect(job).not.toBeNull();
    expect(job?.id).toBe('test-1');
    expect(job?.state).toBe('pending');
    expect(job?.attempts).toBe(0);
  });

  it('should execute a job successfully', async () => {
    await jobService.enqueue('test-exec-1', 'echo "success"');
    
    const engine = new WorkerEngine();
    const claimed = await jobService.claimNextJobs(engine.workerId, 1);
    expect(claimed.length).toBe(1);
    
    // Manually process it as the engine does
    await (engine as any).executeJob(claimed[0]);
    
    const finalJob = await db.select().from(jobs).where(eq(jobs.id, 'test-exec-1')).get();
    expect(finalJob?.state).toBe('completed');
    expect(finalJob?.stdout).toContain('success');
  });

  it('should retry a failed job and use exponential backoff', async () => {
    // Set low maxRetries for quick test
    await configService.set('maxRetries', '2');
    await configService.set('backoffBase', '2');

    await jobService.enqueue('test-fail-1', 'exit 1'); // This will fail
    
    const engine = new WorkerEngine();
    
    // Attempt 1
    const claimed1 = await jobService.claimNextJobs(engine.workerId, 1);
    await (engine as any).executeJob(claimed1[0]);

    let job = await db.select().from(jobs).where(eq(jobs.id, 'test-fail-1')).get();
    expect(job?.state).toBe('failed');
    expect(job?.attempts).toBe(1);
    expect(job?.nextRetryAt).toBeGreaterThan(Date.now());

    // Force retry time to now to bypass waiting
    await db.update(jobs).set({ nextRetryAt: Date.now() - 1000 }).where(eq(jobs.id, 'test-fail-1'));

    // Attempt 2
    const claimed2 = await jobService.claimNextJobs(engine.workerId, 1);
    expect(claimed2.length).toBe(1);
    await (engine as any).executeJob(claimed2[0]);

    job = await db.select().from(jobs).where(eq(jobs.id, 'test-fail-1')).get();
    expect(job?.state).toBe('dead');
    expect(job?.attempts).toBe(2);
  });

  it('should recover orphaned jobs', async () => {
    // Insert a job stuck in processing
    await db.insert(jobs).values({
      id: 'orphan-1',
      command: 'sleep 10',
      state: 'processing',
      workerId: 'dead-worker',
      attempts: 0,
      maxRetries: 3,
      createdAt: Date.now(),
      updatedAt: Date.now() - 60000 // 1 minute ago
    });

    // Assume default timeout is 30s. So 2x is 60s. This should recover.
    const recovered = await jobService.recoverOrphanedJobs();
    expect(recovered).toBe(1);

    const job = await db.select().from(jobs).where(eq(jobs.id, 'orphan-1')).get();
    expect(job?.state).toBe('pending');
    expect(job?.workerId).toBeNull();
  });
});
