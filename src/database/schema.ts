import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

export const jobs = sqliteTable('jobs', {
  id: text('id').primaryKey(),
  command: text('command').notNull(),
  state: text('state', { enum: ['pending', 'processing', 'completed', 'failed', 'dead'] }).notNull(),
  attempts: integer('attempts').default(0).notNull(),
  maxRetries: integer('maxRetries').default(3).notNull(),
  priority: integer('priority').default(0).notNull(),
  timeout: integer('timeout'),
  runAt: integer('runAt'),
  createdAt: integer('createdAt').notNull(),
  updatedAt: integer('updatedAt').notNull(),
  startedAt: integer('startedAt'),
  completedAt: integer('completedAt'),
  duration: integer('duration'),
  nextRetryAt: integer('nextRetryAt'),
  workerId: text('workerId'),
  stdout: text('stdout'),
  stderr: text('stderr'),
  exitCode: integer('exitCode'),
  lastError: text('lastError'),
}, (table) => ({
  stateIdx: index('state_idx').on(table.state),
  priorityIdx: index('priority_idx').on(table.priority),
  runAtIdx: index('runAt_idx').on(table.runAt),
  createdAtIdx: index('createdAt_idx').on(table.createdAt),
  nextRetryAtIdx: index('nextRetryAt_idx').on(table.nextRetryAt),
}));

export const config = sqliteTable('config', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export const workers = sqliteTable('workers', {
  id: text('id').primaryKey(),
  status: text('status', { enum: ['active', 'stopping'] }).notNull(),
  startedAt: integer('startedAt').notNull(),
  lastHeartbeat: integer('lastHeartbeat').notNull(),
});
