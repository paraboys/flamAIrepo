import { Worker } from '../entities/worker';

export interface IWorkerRepository {
  register(workerId: string): Promise<void>;
  unregister(workerId: string): Promise<void>;
  heartbeat(workerId: string): Promise<void>;
  listActive(): Promise<Worker[]>;
  updateStatus(workerId: string, status: Worker['status']): Promise<void>;
}
