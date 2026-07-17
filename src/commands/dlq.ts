import { Command } from 'commander';
import chalk from 'chalk';
import Table from 'cli-table3';
import { jobService } from '../services/index';

export const dlqCommand = new Command('dlq')
  .description('Manage Dead Letter Queue jobs');

dlqCommand
  .command('list')
  .description('View dead jobs')
  .action(async () => {
    const deadJobs = await jobService.listByState('dead');
    if (deadJobs.length === 0) {
      console.log(chalk.gray('No dead jobs found.'));
      return;
    }
    const table = new Table({ head: ['ID', 'Command', 'Attempts', 'Last Error'] });
    deadJobs.forEach(j => table.push([j.id, j.command, j.attempts, j.lastError || 'N/A']));
    console.log(table.toString());
  });

dlqCommand
  .command('retry <id>')
  .description('Retry a specific dead job (returns it to pending)')
  .action(async (id) => {
    const job = await jobService.getById(id);
    if (!job || job.state !== 'dead') {
      console.log(chalk.red(`Job ${id} is not in the Dead Letter Queue.`));
      return;
    }
    await jobService.enqueue(job.id, job.command, job.priority, job.timeout);
    console.log(chalk.green(`\n✔ Successfully returned job ${id} to pending state`));
  });
