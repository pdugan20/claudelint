/**
 * Config Debugging Utilities
 *
 * Helps users debug configuration issues by:
 * - Printing resolved configuration
 * - Showing effective config for specific files
 * - Validating config against rule registry
 */

import { existsSync } from 'fs';
import { loadAndValidateConfig } from './utils/config-loader';
import { resolve, dirname } from 'path';
import chalk from 'chalk';
import { findConfigFile, ClaudeLintConfig, resolveTargets } from '../utils/config/types';
import { loadConfigWithExtends as loadConfig } from '../utils/config/extends';
import { applyOverrides } from '../utils/config/overrides';
import { RuleRegistry } from '../utils/rules/registry';
import { logger } from './utils/logger';

export interface ConfigDebugOptions {
  format?: 'json' | 'table';
  configPath?: string;
  customRules?: boolean;
}

export class ConfigDebugger {
  /**
   * Print resolved configuration
   */
  static printConfig(options: ConfigDebugOptions = {}): void {
    const cwd = process.cwd();
    const configPath = options.configPath || findConfigFile(cwd);

    if (!configPath) {
      logger.warn('No configuration file found.');
      logger.newline();
      logger.log('Searched locations:');
      logger.detail('- .claudelintrc.json');
      logger.detail('- .claudelintrc.js');
      logger.detail('- package.json (claudelint key)');
      logger.newline();
      logger.info('Run "claudelint init" to create a configuration file.');
      process.exit(1);
    }

    if (!existsSync(configPath)) {
      logger.error(`Config file not found: ${configPath}`);
      process.exit(1);
    }

    const config = loadConfig(configPath);
    const format = options.format || 'json';

    logger.log(`Configuration loaded from: ${configPath}`);
    logger.newline();

    this.writeConfig(config, configPath, format);
  }

  private static writeConfig(
    config: ClaudeLintConfig,
    source: string,
    format: ConfigDebugOptions['format']
  ): void {
    if (format === 'table') {
      this.printConfigTable(config, source);
      return;
    }
    process.stdout.write(
      JSON.stringify({ ...config, targets: resolveTargets(config) }, null, 2) + '\n'
    );
  }

  /**
   * Print config as a table (human-readable)
   */
  private static printConfigTable(config: ClaudeLintConfig, configPath: string): void {
    logger.log(chalk.bold('Configuration Summary:'));
    logger.log('='.repeat(60));
    logger.log(`Source: ${configPath}`);
    logger.newline();

    // Rules section
    if (config.rules && Object.keys(config.rules).length > 0) {
      logger.log('Rules:');
      logger.log('-'.repeat(60));
      const rules = Object.entries(config.rules).sort(([a], [b]) => a.localeCompare(b));
      for (const [ruleId, ruleConfig] of rules) {
        const rule = RuleRegistry.get(ruleId);
        const severity = typeof ruleConfig === 'string' ? ruleConfig : ruleConfig.severity;
        const status = severity === 'error' ? '✗' : severity === 'warn' ? '!' : '○';
        const category = rule ? `[${rule.category}]` : '';
        logger.detail(`${status} ${ruleId.padEnd(30)} ${String(severity).padEnd(8)} ${category}`);
      }
      logger.newline();
    }

    // Output section
    if (config.output) {
      logger.log('Output:');
      logger.log('-'.repeat(60));
      logger.detail(`Format:  ${config.output.format || 'stylish'}`);
      logger.detail(`Verbose: ${config.output.verbose ? 'yes' : 'no'}`);
      logger.newline();
    }

    // Other options
    if (config.maxWarnings !== undefined) {
      logger.log('Limits:');
      logger.log('-'.repeat(60));
      logger.detail(`Max warnings: ${config.maxWarnings}`);
      logger.newline();
    }

    if (config.reportUnusedDisableDirectives !== undefined) {
      logger.log('Directives:');
      logger.log('-'.repeat(60));
      logger.log(
        `  Report unused disables: ${config.reportUnusedDisableDirectives ? 'yes' : 'no'}`
      );
      logger.newline();
    }

    if (config.instructionFiles !== undefined) {
      logger.log('Instruction files:');
      logger.log('-'.repeat(60));
      logger.detail(`Project instructions: ${config.instructionFiles}`);
      logger.newline();
    }

    logger.log('Targets:');
    logger.log('-'.repeat(60));
    logger.detail(
      `${resolveTargets(config).join(', ')}${config.targets === undefined ? ' (default)' : ''}`
    );
    logger.newline();
  }

  /**
   * Resolve effective configuration for a specific file
   */
  static resolveConfigForFile(filePath: string, options: ConfigDebugOptions = {}): void {
    const absolutePath = resolve(process.cwd(), filePath);

    if (!existsSync(absolutePath)) {
      logger.error(`Error: File not found: ${absolutePath}`);
      process.exit(1);
    }

    // Find config file starting from file's directory
    const fileDir = dirname(absolutePath);
    const configPath = options.configPath || findConfigFile(fileDir);

    const config = applyOverrides(
      loadAndValidateConfig({
        config: configPath ?? undefined,
        projectRoot: configPath ? dirname(resolve(configPath)) : fileDir,
        customRules: options.customRules === true,
        inspecting: true,
      }),
      absolutePath
    );
    const source = configPath ?? 'claudelint:recommended';
    logger.log(`File: ${filePath}`);
    logger.log(`Config: ${source}`);
    logger.newline();
    this.writeConfig(config, source, options.format);
  }

  /**
   * Validate configuration and show helpful errors
   */
  static validateConfig(configPath?: string, customRules = false): void {
    const path = configPath || findConfigFile(process.cwd());
    const config = loadAndValidateConfig({
      config: path ?? undefined,
      projectRoot: path ? dirname(resolve(path)) : process.cwd(),
      customRules,
      inspecting: true,
    });
    const enabled = Object.values(config.rules ?? {}).filter(
      (entry) => (typeof entry === 'string' ? entry : entry.severity) !== 'off'
    );
    logger.log('✓ Configuration is valid');
    logger.newline();
    logger.detail(`${enabled.length} rules enabled`);
    logger.detail(`Format: ${config.output?.format || 'stylish'}`);
    if (config.maxWarnings !== undefined) logger.detail(`Max warnings: ${config.maxWarnings}`);
  }
}
