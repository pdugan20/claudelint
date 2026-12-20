#!/usr/bin/env node

/**
 * claudelint CLI - Main entry point
 *
 * This file is intentionally kept small (~200 lines) following ESLint/Prettier patterns.
 * Command implementations are in src/cli/commands/
 * Utilities are in src/cli/utils/
 */

import { Command } from 'commander';
import { readFileSync } from 'fs';
import { join } from 'path';

import { logger } from './cli/utils/logger';
import { registerCommands } from './cli/commands';

// Read version from package.json
const packageJsonPath = join(__dirname, '../package.json');
const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8')) as { version: string };
const version: string = packageJson.version;

// Create Commander program
const program = new Command();

// Program metadata
program
  .name('claudelint')
  .description('Lint Claude Code and Codex project files')
  .version(`claudelint v${version}`)
  .addHelpText(
    'after',
    `
Examples:
  claudelint                                Lint the current project
  claudelint --fix                          Lint and auto-fix problems
  claudelint --format json -o report.json   Save JSON report to file
  claudelint --changed                      Lint only uncommitted changes
  claudelint init                           Set up configuration
  claudelint explain <rule-id>              Get detailed rule documentation

Documentation: https://claudelint.com`
  );

// Reserve 1 for validation results. Commander uses a nonzero exit for usage errors.
program.exitOverride((error) => process.exit(error.exitCode === 0 ? 0 : 2));
registerCommands(program);

// Parse command line arguments
program.parseAsync().catch((error: unknown) => {
  logger.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 2;
});

// Check for updates (non-blocking, respects NO_UPDATE_NOTIFIER and CI)
import { checkForUpdate } from './cli/utils/update-check';
const updateMessage = checkForUpdate(version);
if (updateMessage) {
  // Use stderr so it doesn't interfere with JSON/piped output
  process.stderr.write(`\n${updateMessage}\n`);
}
