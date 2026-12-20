/**
 * Configuration-related commands
 *
 * - init: Initialize claudelint configuration
 * - print-config: Print resolved configuration
 * - resolve-config: Show effective configuration for a specific file
 * - validate-config: Validate configuration file
 */

import { Command, Option } from 'commander';
import { InitWizard } from '../init-wizard';
import { ConfigDebugger } from '../config-debug';

/**
 * Register all configuration-related commands
 *
 * @param program - Commander program instance
 */
export function registerConfigCommands(program: Command): void {
  // init command
  program
    .command('init')
    .description('Initialize claudelint configuration')
    .option('-y, --yes', 'Use default configuration without prompts')
    .option('--force', 'Overwrite .claudelintrc.json during full setup')
    .option(
      '--hooks',
      'Run built-in rules at Claude Code startup (with --yes alone, only update settings)'
    )
    .addOption(
      new Option('--preset <name>', 'Preset for full setup with --yes').choices([
        'recommended',
        'strict',
        'all',
      ])
    )
    .action(
      async (options: { yes?: boolean; force?: boolean; hooks?: boolean; preset?: string }) => {
        const wizard = new InitWizard();
        await wizard.run(options);
      }
    );

  // print-config command
  program
    .command('print-config')
    .description('Print resolved configuration')
    .addOption(
      new Option('--format <format>', 'Output format').choices(['json', 'table']).default('json')
    )
    .option('--config <path>', 'Path to config file')
    .action((options: { format?: 'json' | 'table'; config?: string }) => {
      ConfigDebugger.printConfig({ format: options.format, configPath: options.config });
    });

  // resolve-config command
  program
    .command('resolve-config <file>')
    .description('Show effective configuration for a specific file')
    .addOption(
      new Option('--format <format>', 'Output format').choices(['json', 'table']).default('json')
    )
    .option('--config <path>', 'Path to config file')
    .option('--custom-rules', 'Load project rule modules when inspecting a trusted project')
    .action(
      (
        file: string,
        options: { format?: 'json' | 'table'; config?: string; customRules?: boolean }
      ) => {
        ConfigDebugger.resolveConfigForFile(file, {
          customRules: options.customRules,
          format: options.format,
          configPath: options.config,
        });
      }
    );

  // validate-config command
  program
    .command('validate-config')
    .description('Validate configuration file')
    .option('--config <path>', 'Path to config file')
    .option('--custom-rules', 'Load project rule modules when inspecting a trusted project')
    .action((options: { config?: string; customRules?: boolean }) => {
      ConfigDebugger.validateConfig(options.config, options.customRules);
    });
}
