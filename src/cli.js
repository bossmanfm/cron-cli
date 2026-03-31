const { Command } = require('commander');
const chalk = require('chalk');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { exec } = require('child_process');

const CRON_DIR = path.join(os.homedir(), '.cron-cli');
const JOBS_FILE = path.join(CRON_DIR, 'jobs.json');

const program = new Command();

function ensureDir() {
  if (!fs.existsSync(CRON_DIR)) {
    fs.mkdirSync(CRON_DIR, { recursive: true });
  }
}

function loadJobs() {
  ensureDir();
  if (!fs.existsSync(JOBS_FILE)) return [];
  return JSON.parse(fs.readFileSync(JOBS_FILE, 'utf8'));
}

function saveJobs(jobs) {
  ensureDir();
  fs.writeFileSync(JOBS_FILE, JSON.stringify(jobs, null, 2));
}

function validateCron(expression) {
  const parts = expression.split(' ');
  if (parts.length !== 5) return false;
  return parts.every(p => /^[\*0-9,-\/]+$/.test(p));
}

function describeCron(expression) {
  const parts = expression.split(' ');
  if (parts[0] === '*') return 'Every minute';
  if (parts[0].startsWith('*/')) return `Every ${parts[0].slice(2)} minutes`;
  return `At minute ${parts[0]}`;
}

program
  .name('croncli')
  .description('Cron job manager')
  .version('1.0.0');

program
  .command('add <name>')
  .description('Add new cron job')
  .requiredOption('-s, --schedule <cron>', 'Cron expression (e.g., "*/5 * * * *")')
  .requiredOption('-c, --command <cmd>', 'Command to run')
  .action((name, options) => {
    if (!validateCron(options.schedule)) {
      console.log(chalk.red('❌ Invalid cron expression. Format: min hour day month weekday'));
      console.log(chalk.gray('Example: */5 * * * * (every 5 minutes)'));
      return;
    }

    const jobs = loadJobs();
    
    if (jobs.find(j => j.name === name)) {
      console.log(chalk.red(`❌ Job "${name}" already exists`));
      return;
    }

    jobs.push({
      name,
      schedule: options.schedule,
      command: options.command,
      enabled: true,
      createdAt: new Date().toISOString(),
      runCount: 0
    });

    saveJobs(jobs);
    console.log(chalk.green(`✅ Job added: ${name}`));
    console.log(chalk.gray(`   Schedule: ${options.schedule} (${describeCron(options.schedule)})`));
    console.log(chalk.gray(`   Command: ${options.command}`));
  });

program
  .command('list')
  .description('List all cron jobs')
  .action(() => {
    const jobs = loadJobs();

    if (jobs.length === 0) {
      console.log(chalk.gray('No jobs configured'));
      return;
    }

    console.log(chalk.cyan('\n📋 Cron Jobs:\n'));
    jobs.forEach(job => {
      const status = job.enabled ? chalk.green('✓') : chalk.red('✗');
      console.log(`${status} ${chalk.bold(job.name)}`);
      console.log(`   Schedule: ${job.schedule} (${describeCron(job.schedule)})`);
      console.log(`   Command: ${job.command}`);
      console.log(`   Runs: ${job.runCount}`);
      console.log();
    });
  });

program
  .command('remove <name>')
  .description('Remove cron job')
  .action((name) => {
    const jobs = loadJobs();
    const index = jobs.findIndex(j => j.name === name);

    if (index === -1) {
      console.log(chalk.red(`❌ Job not found: ${name}`));
      return;
    }

    jobs.splice(index, 1);
    saveJobs(jobs);
    console.log(chalk.green(`✅ Removed: ${name}`));
  });

program
  .command('enable <name>')
  .description('Enable cron job')
  .action((name) => {
    const jobs = loadJobs();
    const job = jobs.find(j => j.name === name);

    if (!job) {
      console.log(chalk.red(`❌ Job not found: ${name}`));
      return;
    }

    job.enabled = true;
    saveJobs(jobs);
    console.log(chalk.green(`✅ Enabled: ${name}`));
  });

program
  .command('disable <name>')
  .description('Disable cron job')
  .action((name) => {
    const jobs = loadJobs();
    const job = jobs.find(j => j.name === name);

    if (!job) {
      console.log(chalk.red(`❌ Job not found: ${name}`));
      return;
    }

    job.enabled = false;
    saveJobs(jobs);
    console.log(chalk.yellow(`✗ Disabled: ${name}`));
  });

program
  .command('run <name>')
  .description('Run job manually')
  .action((name) => {
    const jobs = loadJobs();
    const job = jobs.find(j => j.name === name);

    if (!job) {
      console.log(chalk.red(`❌ Job not found: ${name}`));
      return;
    }

    console.log(chalk.cyan(`⚡ Running: ${name}`));
    console.log(chalk.gray(`$ ${job.command}\n`));

    exec(job.command, (error, stdout, stderr) => {
      if (stdout) console.log(stdout);
      if (stderr) console.log(chalk.yellow(stderr));
      if (error) console.log(chalk.red(`Error: ${error.message}`));
      
      job.runCount++;
      job.lastRun = new Date().toISOString();
      saveJobs(jobs);
      
      console.log(chalk.green('\n✅ Complete'));
    });
  });

program
  .command('export')
  .description('Export jobs to crontab format')
  .action(() => {
    const jobs = loadJobs().filter(j => j.enabled);

    if (jobs.length === 0) {
      console.log(chalk.gray('No enabled jobs'));
      return;
    }

    console.log(chalk.cyan('\n# Cron jobs:\n'));
    jobs.forEach(job => {
      console.log(`# ${job.name}`);
      console.log(`${job.schedule} ${job.command}`);
      console.log();
    });
  });

program.parse();
