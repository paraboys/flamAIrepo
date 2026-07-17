import { Command } from 'commander';
import chalk from 'chalk';
import Table from 'cli-table3';
import { jobService } from '../services/index';

export const listCommand = new Command('list')
  .description('List jobs by state')
  .option('-s, --state <state>', 'Filter jobs by state (pending, processing, completed, failed, dead)')
  .action(async (options) => {
    const jobs = await jobService.listByState(options.state);
    if (jobs.length === 0) {
      console.log(chalk.gray(`No jobs found with state: ${options.state || 'any'}`));
      return;
    }
    const table = new Table({ head: ['ID', 'State', 'Command', 'Attempts', 'Priority', 'Timeout'] });
    jobs.forEach(j => table.push([j.id, j.state, j.command, j.attempts, j.priority, j.timeout || 'None']));
    console.log(table.toString());
  });
