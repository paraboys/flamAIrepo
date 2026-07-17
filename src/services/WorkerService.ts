import { IWorkerRepository } from '../interfaces/IWorkerRepository';
import { Worker } from '../entities/worker';
import { ConfigService } from './ConfigService';

export class WorkerService {
  constructor(
    private readonly workerRepo: IWorkerRepository,
    private readonly configService: ConfigService
  ) {}

  async register(workerId: string): Promise<void> {
    await this.workerRepo.register(workerId);
  }

  async unregister(workerId: string): Promise<void> {
    await this.workerRepo.unregister(workerId);
  }

  async heartbeat(workerId: string): Promise<void> {
    await this.workerRepo.heartbeat(workerId);
  }

  async setStatus(workerId: string, status: Worker['status']): Promise<void> {
    await this.workerRepo.updateStatus(workerId, status);
  }

  async getActiveWorkers(): Promise<Worker[]> {
    return this.workerRepo.listActive();
  }

  async cleanupDeadWorkers(): Promise<void> {
    const timeout = await this.configService.getDefaultTimeout();
    const threshold = Date.now() - (timeout * 2); // 2x timeout indicates dead worker

    const activeWorkers = await this.getActiveWorkers();
    for (const w of activeWorkers) {
      if (w.lastHeartbeat < threshold) {
        await this.unregister(w.id);
      }
    }
  }
}
