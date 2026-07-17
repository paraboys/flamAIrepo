import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { db } from './index';
import { logger } from '../utils/logger';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function runMigrations() {
  const migrationsFolder = path.resolve(process.cwd(), 'drizzle');
  logger.info(`Running database migrations from ${migrationsFolder}`);
  try {
    migrate(db, { migrationsFolder });
    logger.info('Database migrations completed successfully');
  } catch (err) {
    logger.error({ err }, 'Failed to run database migrations');
    process.exit(1);
  }
}

// Execute migration if run directly
const isMain = process.argv[1] === __filename;
if (isMain) {
  runMigrations();
}
