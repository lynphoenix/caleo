#!/usr/bin/env node

/**
 * Caleo CLI Wrapper
 * Wraps Claude Code to enable remote monitoring and control via web/mobile app
 */

import { Command } from 'commander';
import { CaleoSession } from './CaleoSession';
import * as os from 'os';
import * as path from 'path';
import chalk from 'chalk';

const program = new Command();

program
  .name('caleo')
  .description('Caleo CLI - Remote Claude Code Session Management')
  .version('1.0.0');

program
  .command('start')
  .description('Start a new Claude Code session with remote monitoring')
  .option('-d, --directory <path>', 'Working directory for the session', process.cwd())
  .option('-t, --title <title>', 'Session title', 'Claude Code Session')
  .option(
    '--api-url <url>',
    'Backend API URL',
    process.env.CALEO_API_URL || 'http://localhost:3001'
  )
  .option(
    '--auth-token <token>',
    'Authentication token',
    process.env.CALEO_AUTH_TOKEN || generateDeviceToken()
  )
  .action(async (options) => {
    console.log(chalk.cyan('🚀 Starting Caleo CLI Wrapper...\n'));

    try {
      // Create and start session
      const session = new CaleoSession({
        workingDirectory: path.resolve(options.directory),
        title: options.title,
        apiUrl: options.apiUrl,
        authToken: options.authToken,
        hostname: os.hostname(),
        platform: os.platform(),
      });

      await session.start();

      // Handle graceful shutdown
      process.on('SIGINT', async () => {
        console.log(chalk.yellow('\n\n🛑 Shutting down gracefully...'));
        await session.stop();
        process.exit(0);
      });

      process.on('SIGTERM', async () => {
        console.log(chalk.yellow('\n\n🛑 Shutting down gracefully...'));
        await session.stop();
        process.exit(0);
      });
    } catch (error) {
      console.error(chalk.red('❌ Error starting session:'), error);
      process.exit(1);
    }
  });

program.parse();

/**
 * Generate a unique device token for development
 */
function generateDeviceToken(): string {
  const hostname = os.hostname();
  const timestamp = Date.now();
  return `dev-${hostname}-${timestamp}`;
}
