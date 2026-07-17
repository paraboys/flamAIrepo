import { Command } from 'commander';
import { enqueueCommand } from '../commands/enqueue';
import { workerCommand } from '../commands/worker';
import { statusCommand } from '../commands/status';
import { listCommand } from '../commands/list';
import { dlqCommand } from '../commands/dlq';
import { configCommand } from '../commands/config';
import chalk from 'chalk';

const program = new Command();

program
  .name('queuectl')
  .description(chalk.blue.bold('A lightweight, persistent background job queue system'))
  .version('1.0.0');

// Register Commands
program.addCommand(enqueueCommand);
program.addCommand(workerCommand);
program.addCommand(statusCommand);
program.addCommand(listCommand);
program.addCommand(dlqCommand);
program.addCommand(configCommand);

// Global Error Handling
program.exitOverride();
try {
  program.parseAsync(process.argv).catch((err) => {
    console.error(chalk.red('\n✖ Error:'), err.message);
    process.exit(1);
  });
} catch (err: any) {
  if (err.code === 'commander.help') {
    process.exit(0);
  }
  console.error(chalk.red('\n✖ Error:'), err.message);
  process.exit(1);
}
