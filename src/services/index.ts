import { JobRepository } from '../repositories/JobRepository';
import { WorkerRepository } from '../repositories/WorkerRepository';
import { ConfigRepository } from '../repositories/ConfigRepository';
import { JobService } from './JobService';
import { WorkerService } from './WorkerService';
import { ConfigService } from './ConfigService';

// Initialize repositories
const jobRepository = new JobRepository();
const workerRepository = new WorkerRepository();
const configRepository = new ConfigRepository();

// Initialize services with dependency injection
export const configService = new ConfigService(configRepository);
export const jobService = new JobService(jobRepository, configService);
export const workerService = new WorkerService(workerRepository, configService);
