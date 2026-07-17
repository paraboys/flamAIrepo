import { eq } from 'drizzle-orm';
import { db } from '../database/index';
import { workers } from '../database/schema';
import { Worker } from '../entities/worker';
import { IWorkerRepository } from '../interfaces/IWorkerRepository';

export class WorkerRepository implements IWorkerRepository {
  async register(workerId: string): Promise<void> {
    const now = Date.now();
    await db.insert(workers).values({
      id: workerId,
      status: 'active',
      startedAt: now,
      lastHeartbeat: now,
    });
  }

  async unregister(workerId: string): Promise<void> {
    await db.delete(workers).where(eq(workers.id, workerId));
  }

  async heartbeat(workerId: string): Promise<void> {
    await db.update(workers).set({ lastHeartbeat: Date.now() }).where(eq(workers.id, workerId));
  }

  async listActive(): Promise<Worker[]> {
    const result = await db.select().from(workers).where(eq(workers.status, 'active')).all();
    return result as Worker[];
  }

  async updateStatus(workerId: string, status: Worker['status']): Promise<void> {
    await db.update(workers).set({ status }).where(eq(workers.id, workerId));
  }
}
