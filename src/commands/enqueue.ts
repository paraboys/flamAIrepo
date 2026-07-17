import { Command } from 'commander';
import chalk from 'chalk';
import { jobService } from '../services/index';

export const enqueueCommand = new Command('enqueue')
  .description('Add a new job to the queue')
  .argument('<id>', 'Unique ID for the job')
  .argument('<command>', 'Command to execute')
  .option('-p, --priority <number>', 'Set job priority (higher is executed first)', '0')
  .option('-t, --timeout <number>', 'Set job timeout in ms')
  .action(async (id, command, options) => {
    try {
      const priority = parseInt(options.priority, 10);
      const timeout = options.timeout ? parseInt(options.timeout, 10) : null;
      await jobService.enqueue(id, command, priority, timeout);
      console.log(chalk.green(`\n✔ Successfully enqueued job ${id}`));
    } catch (err: any) {
      console.error(chalk.red(`\n✖ Failed to enqueue job:`), err.message);
    }
  })
  .addHelpText('after', `
Examples:
  $ queuectl enqueue '{"id":"job1","command":"sleep 2"}'
  $ queuectl enqueue '{"id":"job2","command":"echo hi"}' -p 10
`);
