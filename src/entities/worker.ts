import { z } from 'zod';

export const WorkerSchema = z.object({
  id: z.string(),
  status: z.enum(['active', 'stopping']),
  startedAt: z.number().int(),
  lastHeartbeat: z.number().int(),
});

export type Worker = z.infer<typeof WorkerSchema>;
