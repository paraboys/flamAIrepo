import { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import { jobs, config, workers } from '../database/schema';

export type Job = InferSelectModel<typeof jobs>;
export type InsertJob = InferInsertModel<typeof jobs>;

export type Config = InferSelectModel<typeof config>;
export type InsertConfig = InferInsertModel<typeof config>;

export type Worker = InferSelectModel<typeof workers>;
export type InsertWorker = InferInsertModel<typeof workers>;

export type JobState = 'pending' | 'processing' | 'completed' | 'failed' | 'dead';
