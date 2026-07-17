import { eq, sql, and, or, isNull, lte, asc, desc } from 'drizzle-orm';
import { db } from '../database/index';
import { jobs } from '../database/schema';
import { Job } from '../entities/job';
import { IJobRepository } from '../interfaces/IJobRepository';

export class JobRepository implements IJobRepository {
  async create(job: Job): Promise<void> {
    await db.insert(jobs).values(job);
  }

  async findById(id: string): Promise<Job | null> {
    const result = await db.select().from(jobs).where(eq(jobs.id, id)).get();
    return (result as Job) || null;
  }

  /**
   * Atomic Job Claiming implementation.
   * Utilizes better-sqlite3 synchronous transaction to read and immediately write.
   */
  async claimNextJobs(workerId: string, limit: number): Promise<Job[]> {
    const claimedJobs: Job[] = [];
    const now = Date.now();

    // SQLite transactions MUST be synchronous in better-sqlite3.
    const transaction = db.transaction((tx) => {
      // 1. Fetch the top pending/failed jobs based on priority, runAt, nextRetryAt
      const candidates = tx
        .select({ id: jobs.id })
        .from(jobs)
        .where(
          or(
            and(eq(jobs.state, 'pending'), or(isNull(jobs.runAt), lte(jobs.runAt, now))),
            and(eq(jobs.state, 'failed'), lte(jobs.nextRetryAt, now))
          )
        )
        .orderBy(desc(jobs.priority), asc(jobs.createdAt))
        .limit(limit)
        .all();

      // 2. Atomically claim them using UPDATE ... RETURNING
      for (const row of candidates) {
        const result = tx
          .update(jobs)
          .set({
            state: 'processing',
            workerId: workerId,
            startedAt: now,
            updatedAt: now,
          })
          .where(and(eq(jobs.id, row.id), or(eq(jobs.state, 'pending'), eq(jobs.state, 'failed'))))
          .returning()
          .get();

        if (result) {
          claimedJobs.push(result as Job);
        }
      }
    });

    return claimedJobs;
  }

  async updateState(id: string, state: Job['state'], payload: Partial<Job>): Promise<void> {
    await db.update(jobs).set({ ...payload, state, updatedAt: Date.now() }).where(eq(jobs.id, id));
  }

  async listByState(state?: Job['state']): Promise<Job[]> {
    if (state) {
      return (await db.select().from(jobs).where(eq(jobs.state, state)).all()) as Job[];
    }
    return (await db.select().from(jobs).all()) as Job[];
  }

  async getStats(): Promise<Record<string, number>> {
    const result = await db
      .select({
        state: jobs.state,
        count: sql<number>`count(*)`,
      })
      .from(jobs)
      .groupBy(jobs.state)
      .all();

    const stats: Record<string, number> = {
      pending: 0, processing: 0, completed: 0, failed: 0, dead: 0
    };
    for (const row of result) {
      stats[row.state] = row.count;
    }
    return stats;
  }

  async recoverOrphanedJobs(timeoutMs: number): Promise<number> {
    const threshold = Date.now() - timeoutMs;
    // We assume any job in 'processing' state where the worker hasn't heartbeat within threshold is orphaned.
    // For now, simply finding processing jobs older than timeout (since we'll refine worker logic).
    const result = db.update(jobs)
      .set({ state: 'pending', workerId: null, startedAt: null, updatedAt: Date.now() })
      .where(and(eq(jobs.state, 'processing'), lte(jobs.updatedAt, threshold)))
      .run();
    
    return result.changes;
  }
}
