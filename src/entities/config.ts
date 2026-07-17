import { z } from 'zod';

export const ConfigSchema = z.object({
  key: z.string(),
  value: z.string(),
});

export type Config = z.infer<typeof ConfigSchema>;
