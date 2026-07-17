import { Command } from 'commander';
import chalk from 'chalk';
import Table from 'cli-table3';
import { jobService, workerService } from '../services/index';

export const statusCommand = new Command('status')
  .description('Show summary of all job states & active workers')
  .action(async () => {
    const stats = await jobService.getStats();
    const workers = await workerService.getActiveWorkers();
    
    console.log(chalk.bold.cyan('\n📊 Queue Status'));
    const table = new Table();
    table.push(
      { 'Pending Jobs': stats.pending || 0 },
      { 'Processing Jobs': stats.processing || 0 },
      { 'Completed Jobs': stats.completed || 0 },
      { 'Failed Jobs': stats.failed || 0 },
      { 'Dead Jobs (DLQ)': stats.dead || 0 },
      { 'Active Workers': workers.length }
    );
    console.log(table.toString());
  });
