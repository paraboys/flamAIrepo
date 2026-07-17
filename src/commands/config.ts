import { Command } from 'commander';
import chalk from 'chalk';
import Table from 'cli-table3';
import { configService } from '../services/index';

export const configCommand = new Command('config')
  .description('Manage queue configuration (retry, backoff, etc.)');

configCommand
  .command('get <key>')
  .description('Get a configuration value')
  .action(async (key) => {
    console.log(chalk.yellow(`Getting config for key: ${key}`));
    // TODO: Forward to ConfigService
  });

configCommand
  .command('set <key> <value>')
  .description('Set a configuration value')
  .action(async (key, value) => {
    await configService.set(key, value);
    console.log(chalk.green(`\n✔ Configuration updated: ${key} = ${value}`));
  });

configCommand
  .command('list')
  .description('List all configurations')
  .action(async () => {
    const configs = await configService.getAll();
    const table = new Table({ head: ['Key', 'Value'] });
    for (const [key, value] of Object.entries(configs)) {
      table.push([key, value]);
    }
    console.log(chalk.bold.cyan('\n⚙️  Configuration'));
    if (Object.keys(configs).length === 0) {
      console.log(chalk.gray('No configurations found.'));
    } else {
      console.log(table.toString());
    }
  });

configCommand
  .command('reset')
  .description('Reset configurations to default')
  .action(async () => {
    console.log(chalk.yellow('Resetting config to defaults...'));
    // TODO: Forward to ConfigService
  });
