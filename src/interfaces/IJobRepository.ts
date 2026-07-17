import { Job } from '../entities/job';

export interface IJobRepository {
  create(job: Job): Promise<void>;
  findById(id: string): Promise<Job | null>;
  claimNextJobs(workerId: string, limit: number): Promise<Job[]>;
  updateState(id: string, state: Job['state'], payload: Partial<Job>): Promise<void>;
  listByState(state?: Job['state']): Promise<Job[]>;
  getStats(): Promise<Record<string, number>>;
  recoverOrphanedJobs(timeoutMs: number): Promise<number>;
}
