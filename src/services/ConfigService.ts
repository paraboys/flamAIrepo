import { IConfigRepository } from '../interfaces/IConfigRepository';

export class ConfigService {
  constructor(private readonly configRepo: IConfigRepository) {}

  async get(key: string, defaultValue?: string): Promise<string> {
    const value = await this.configRepo.get(key);
    if (value !== null) {
      return value;
    }
    if (defaultValue !== undefined) {
      return defaultValue;
    }
    throw new Error(`Configuration key '${key}' not found and no default provided.`);
  }

  async set(key: string, value: string): Promise<void> {
    await this.configRepo.set(key, value);
  }

  async getAll(): Promise<Record<string, string>> {
    return await this.configRepo.getAll();
  }

  async getBackoffBase(): Promise<number> {
    const val = await this.get('backoffBase', '2');
    return parseInt(val, 10);
  }

  async getMaxRetries(): Promise<number> {
    const val = await this.get('maxRetries', '3');
    return parseInt(val, 10);
  }

  async getDefaultTimeout(): Promise<number> {
    const val = await this.get('defaultTimeout', '30000');
    return parseInt(val, 10);
  }

  async getPollInterval(): Promise<number> {
    const val = await this.get('pollInterval', '1000');
    return parseInt(val, 10);
  }
}
