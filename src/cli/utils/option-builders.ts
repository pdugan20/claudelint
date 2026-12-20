/**
 * Option builder functions
 *
 * Composable functions that register option groups on Commander commands.
 * Groups map directly to help text categories in CLI help output.
 *
 * Usage:
 *   const cmd = program.command('check-all');
 *   addCommonOptions(cmd);
 *   addOutputOptions(cmd);
 *   addEnforcementOptions(cmd);
 */

import { Command, InvalidArgumentError, Option } from 'commander';
import { resolve } from 'path';
import { OUTPUT_FORMATS } from '../../utils/reporting/reporting';

/** Apply --cwd inside the action so failures reach the command's report writer. */
export function applyWorkingDirectory(cwd?: string): void {
  if (cwd === undefined) return;
  const target = resolve(cwd);
  try {
    process.chdir(target);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') throw new Error(`directory does not exist: ${target}`, { cause: error });
    if (code === 'ENOTDIR') throw new Error(`not a directory: ${target}`, { cause: error });
    throw error;
  }
}

/**
 * Add common options shared by all commands
 *
 * Registers: -v/--verbose, -c/--config, --no-config, --debug-config,
 * --warnings-as-errors, --max-warnings
 */
export function addCommonOptions(cmd: Command): Command {
  return cmd
    .option('--cwd <path>', 'Run as if claudelint was started in this directory')
    .option('-v, --verbose', 'Verbose output')
    .option('-c, --config <path>', 'Path to config file')
    .option('--no-config', 'Disable configuration file loading')
    .addOption(
      new Option('--preset <name>', 'Built-in preset when no config file').choices([
        'recommended',
        'strict',
        'all',
      ])
    )
    .option('--debug-config', 'Show configuration loading debug information')
    .option('--warnings-as-errors', 'Treat warnings as errors')
    .option('--max-warnings <number>', 'Fail if warning count exceeds limit', (value: string) => {
      if (!/^(?:-1|\d+)$/.test(value) || !Number.isSafeInteger(Number(value))) {
        throw new InvalidArgumentError('Expected a non-negative integer or -1.');
      }
      return Number(value);
    })
    .option(
      '--rule <rule:severity>',
      'Override rule severity (repeatable, e.g., --rule claude-md-size:off)',
      collectValues,
      []
    );
}

/**
 * Collect repeated option values into an array
 */
function collectValues(value: string, previous: string[]): string[] {
  return previous.concat([value]);
}

/**
 * Add output formatting options
 *
 * Registers: --format, -q/--quiet, --color/--no-color, --explain,
 * --no-collapse, --timing, --show-docs-url
 */
export function addOutputOptions(cmd: Command): Command {
  return cmd
    .addOption(
      new Option('--format <format>', 'Output format (default: stylish)').choices(OUTPUT_FORMATS)
    )
    .option('-o, --output-file <path>', 'Write results to file')
    .option('-q, --quiet', 'Suppress warnings, show only errors')
    .option('--color', 'Force color output')
    .option('--no-color', 'Disable color output')
    .option('--explain', 'Show detailed explanations and fix suggestions')
    .option('--no-collapse', 'Show all issues without collapsing repeated rules')
    .option('--timing', 'Show per-validator timing breakdown')
    .option('--show-docs-url', 'Show documentation URLs for rules');
}

/**
 * Add enforcement options
 *
 * Registers: --strict, --no-deprecated-warnings, --error-on-deprecated,
 * --allow-empty-input
 */
export function addEnforcementOptions(cmd: Command): Command {
  return cmd
    .option('--strict', 'Exit with error on any issues (errors, warnings, or info)')
    .option('--no-deprecated-warnings', 'Suppress warnings about deprecated rules')
    .option('--error-on-deprecated', 'Treat usage of deprecated rules as errors')
    .option('--allow-empty-input', 'Exit 0 when no files to check (useful with lint-staged)');
}

/**
 * Add cache options
 *
 * Registers: --cache, --no-cache, --cache-location
 */
export function addCacheOptions(cmd: Command): Command {
  return cmd
    .option('--cache', 'Enable caching (default: true)')
    .option('--no-cache', 'Disable caching')
    .option('--cache-location <path>', 'Cache directory', '.claudelint-cache')
    .addOption(
      new Option('--cache-strategy <strategy>', 'Cache strategy')
        .choices(['metadata', 'content'])
        .default('metadata')
    );
}

/**
 * Add auto-fix options
 *
 * Registers: --fix, --fix-dry-run, --fix-type
 */
export function addFixOptions(cmd: Command): Command {
  return cmd
    .option('--fix', 'Automatically fix problems')
    .option('--fix-dry-run', 'Preview fixes without applying them')
    .addOption(
      new Option('--fix-type <type>', 'Select the issues to fix')
        .choices(['errors', 'warnings', 'all'])
        .default('all')
    );
}

/**
 * Add file selection options
 *
 * Registers: --ignore-pattern, --no-ignore, --changed, --since
 */
export function addFileSelectionOptions(cmd: Command): Command {
  return cmd
    .option(
      '--ignore-pattern <pattern>',
      'Additional pattern to ignore (repeatable)',
      collectValues,
      []
    )
    .option('--no-ignore', 'Disable ignore file and pattern processing')
    .option('--changed', 'Only check files with uncommitted changes')
    .option('--since <ref>', 'Only check files changed since git ref')
    .option('--stdin', 'Read input from stdin instead of files')
    .option(
      '--stdin-filename <path>',
      'Provide filename context for stdin input (e.g., CLAUDE.md)'
    );
}

/**
 * Add monorepo workspace options
 *
 * Registers: --workspace, --workspaces
 */
export function addWorkspaceOptions(cmd: Command): Command {
  return cmd
    .option(
      '--workspace <name>',
      'Validate a workspace by directory name or path relative to the workspace root'
    )
    .option('--workspaces', 'Validate all workspace packages (works from any directory)');
}
