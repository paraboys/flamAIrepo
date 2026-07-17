import { z } from 'zod';

export const JobSchema = z.object({
  id: z.string(),
  command: z.string().min(1),
  state: z.enum(['pending', 'processing', 'completed', 'failed', 'dead']),
  attempts: z.number().int().min(0),
  maxRetries: z.number().int().min(0),
  priority: z.number().int(),
  timeout: z.number().int().nullable().optional(),
  runAt: z.number().int().nullable().optional(),
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
  startedAt: z.number().int().nullable().optional(),
  completedAt: z.number().int().nullable().optional(),
  duration: z.number().int().nullable().optional(),
  nextRetryAt: z.number().int().nullable().optional(),
  workerId: z.string().nullable().optional(),
  stdout: z.string().nullable().optional(),
  stderr: z.string().nullable().optional(),
  exitCode: z.number().int().nullable().optional(),
  lastError: z.string().nullable().optional(),
});

export type Job = z.infer<typeof JobSchema>;
