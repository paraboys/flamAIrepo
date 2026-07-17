CREATE TABLE `config` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`command` text NOT NULL,
	`state` text NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`maxRetries` integer DEFAULT 3 NOT NULL,
	`priority` integer DEFAULT 0 NOT NULL,
	`timeout` integer,
	`runAt` integer,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL,
	`startedAt` integer,
	`completedAt` integer,
	`duration` integer,
	`nextRetryAt` integer,
	`workerId` text,
	`stdout` text,
	`stderr` text,
	`exitCode` integer,
	`lastError` text
);
--> statement-breakpoint
CREATE INDEX `state_idx` ON `jobs` (`state`);--> statement-breakpoint
CREATE INDEX `priority_idx` ON `jobs` (`priority`);--> statement-breakpoint
CREATE INDEX `runAt_idx` ON `jobs` (`runAt`);--> statement-breakpoint
CREATE INDEX `createdAt_idx` ON `jobs` (`createdAt`);--> statement-breakpoint
CREATE INDEX `nextRetryAt_idx` ON `jobs` (`nextRetryAt`);--> statement-breakpoint
CREATE TABLE `workers` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`startedAt` integer NOT NULL,
	`lastHeartbeat` integer NOT NULL
);
