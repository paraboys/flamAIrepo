import { eq } from 'drizzle-orm';
import { db } from '../database/index';
import { config } from '../database/schema';
import { IConfigRepository } from '../interfaces/IConfigRepository';

export class ConfigRepository implements IConfigRepository {
  async get(key: string): Promise<string | null> {
    const result = await db.select().from(config).where(eq(config.key, key)).get();
    return result ? result.value : null;
  }

  async set(key: string, value: string): Promise<void> {
    // SQLite upsert pattern
    await db.insert(config)
      .values({ key, value })
      .onConflictDoUpdate({ target: config.key, set: { value } });
  }

  async getAll(): Promise<Record<string, string>> {
    const result = await db.select().from(config).all();
    const map: Record<string, string> = {};
    for (const row of result) {
      map[row.key] = row.value;
    }
    return map;
  }

  async delete(key: string): Promise<void> {
    await db.delete(config).where(eq(config.key, key));
  }
}
