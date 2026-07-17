import { Command } from 'commander';
import chalk from 'chalk';
import { WorkerEngine } from '../workers/WorkerEngine';
import { workerService } from '../services/index';

export const workerCommand = new Command('worker')
  .description('Manage worker processes');

workerCommand
  .command('start')
  .description('Start one or more workers')
  .option('-c, --count <number>', 'Number of workers to start', '1')
  .action(async (options) => {
    const count = parseInt(options.count, 10);
    console.log(chalk.yellow(`Starting ${count} worker(s)...`));
    
    // Fork the process to run multiple workers, or just run in the same process with Promise.all
    const promises = [];
    for (let i = 0; i < count; i++) {
      const engine = new WorkerEngine();
      promises.push(engine.start());
    }
    await Promise.all(promises);
  });

workerCommand
  .command('stop')
  .description('Stop running workers gracefully')
  .action(async () => {
    console.log(chalk.yellow('Stopping workers gracefully...'));
    const active = await workerService.getActiveWorkers();
    for (const w of active) {
      await workerService.setStatus(w.id, 'stopping');
    }
    console.log(chalk.green(`Sent graceful stop signal to ${active.length} active workers.`));
  });

workerCommand
  .command('list')
  .description('List active workers')
  .action(async () => {
    console.log(chalk.yellow('Listing active workers...'));
    const active = await workerService.getActiveWorkers();
    if (active.length === 0) {
      console.log(chalk.gray('No active workers found.'));
    } else {
      active.forEach(w => console.log(chalk.green(`Worker ID: ${w.id} | Status: ${w.status} | Uptime: ${Math.floor((Date.now() - w.startedAt)/1000)}s`)));
    }
  });
