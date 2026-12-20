/**
 * Configuration loading utilities for CLI commands
 *
 * Follows ESLint pattern: all commands load config by default, --no-config to opt-out
 */

import { findConfigFile, validateConfig } from '../../utils/config/types';
import { loadConfigWithExtends, getBuiltinPresetPath } from '../../utils/config/extends';
import { ConfigError, validateAllRuleOptions } from '../../utils/config/resolver';
import { ClaudeLintConfig, RuleConfig } from '../../utils/config/types';
import { RuleRegistry } from '../../utils/rules/registry';
import { CustomRuleLoader, CustomRuleLoadResult } from '../../utils/rules/loader';
import { logger } from './logger';

/** A project rule can run without an entry in the configuration. Report every load failure. */
export function assertCustomRulesLoaded(results: CustomRuleLoadResult[]): void {
  const failed = results.filter((rule) => !rule.success);
  if (failed.length) {
    throw new ConfigError(
      'Failed to load custom rules:\n' +
        failed.map((rule) => rule.filePath + ': ' + rule.error).join('\n')
    );
  }
}

/**
 * Load custom rules so their IDs are in the registry before config validation.
 * Uses the synchronous load path since jiti (the TypeScript loader) is synchronous.
 */
let customRulesLoaded = false;
export function ensureCustomRulesLoaded(root = process.cwd()): void {
  if (customRulesLoaded) return;
  const loader = new CustomRuleLoader();
  assertCustomRulesLoaded(loader.loadCustomRulesSync(root));
  customRulesLoaded = true;
}

interface ConfigLoaderOptions {
  projectRoot?: string;
  inspecting?: boolean;
  customRules?: boolean;
  rule?: string[];
  config?: string | false; // Commander sets config to false when --no-config is used
  preset?: string; // Override default preset (e.g., 'all', 'strict')
  verbose?: boolean;
  debugConfig?: boolean;
}

/**
 * Load configuration without validation
 *
 * Use this when custom rules need to be registered before config validation
 * (custom rule IDs must be in the registry for validation to pass).
 *
 * @param options - Command options (config, verbose, debugConfig)
 * @returns Loaded config object (empty if --no-config)
 */
export function loadConfig(
  options: ConfigLoaderOptions,
  read: (path: string) => ClaudeLintConfig = loadConfigWithExtends
): ClaudeLintConfig {
  // Skip config loading if --no-config flag is set (Commander sets config to false)
  if (options.config === false) {
    if (options.verbose || options.debugConfig) {
      logger.info('Skipping config file (--no-config)');
    }
    return {};
  }

  const projectRoot = options.projectRoot ?? process.cwd();
  if (options.debugConfig && !options.config) {
    logger.info(`[Config Debug] Searching for config file from: ${projectRoot}`);
  }
  const configPath = options.config || findConfigFile(projectRoot);
  if (!configPath) {
    const presetName = options.preset || 'recommended';
    const presetPath = getBuiltinPresetPath(presetName);
    if (!presetPath) throw new ConfigError(`Unknown preset: ${presetName}`);
    if (options.verbose || options.debugConfig) {
      logger.info(`No config file found, using claudelint:${presetName} preset`);
    }
    return read(presetPath);
  }

  if (options.debugConfig) {
    logger.info(
      `[Config Debug] ${options.config ? 'Loading config from' : 'Found config file'}: ${configPath}`
    );
  }
  let config: ClaudeLintConfig;
  try {
    config = read(configPath);
  } catch (error: unknown) {
    throw new ConfigError(
      `Error loading config file: ${configPath}\n${error instanceof Error ? error.message : String(error)}`
    );
  }
  if ((options.verbose ?? config.output?.verbose) || options.debugConfig) {
    logger.info(`Using config file: ${configPath}`);
  }
  if (options.debugConfig) {
    logger.info('[Config Debug] Loaded config (with extends resolved):');
    logger.log(JSON.stringify(config, null, 2));
  }
  return config;
}

/**
 * Validate a loaded configuration against the rule registry
 *
 * Call this after custom rules have been registered so their IDs are recognized.
 *
 * @param config - Previously loaded config object
 */
export function validateLoadedConfig(
  config: ClaudeLintConfig,
  options: ConfigLoaderOptions = {}
): void {
  // Validate config against rule registry (rule IDs exist)
  const configErrors = validateConfig(config);
  const problems = configErrors.map((error) => {
    const prefix = error.severity === 'error' ? '✗ Error:' : '! Warning:';
    return `${prefix} ${error.message}`;
  });
  if (configErrors.some((error) => error.severity === 'error')) {
    if (options.customRules === false && configErrors.some((error) => error.ruleId)) {
      problems.push(
        options.inspecting
          ? 'Pass --custom-rules to load project rules from a trusted project.'
          : 'With --no-custom-rules, use --config <path> with built-in rules only.'
      );
    }
    throw new ConfigError('Configuration validation errors:\n' + problems.join('\n'));
  }
  for (const warning of problems) logger.warn(warning);
  validateAllRuleOptions(config);

  // Apply --rule CLI overrides (highest precedence)
  if (options.rule && options.rule.length > 0) {
    if (!config.rules) config.rules = {};
    for (const ruleOverride of options.rule) {
      const colonIdx = ruleOverride.lastIndexOf(':');
      if (colonIdx === -1) {
        throw new ConfigError(
          `Invalid --rule format: "${ruleOverride}". Expected "rule-id:severity"`
        );
      }
      const ruleId = ruleOverride.slice(0, colonIdx);
      const severity = ruleOverride.slice(colonIdx + 1);
      if (!['off', 'warn', 'error'].includes(severity)) {
        throw new ConfigError(
          `Invalid severity "${severity}" in --rule "${ruleOverride}". Use off, warn, or error.`
        );
      }
      if (!RuleRegistry.exists(ruleId)) {
        throw new ConfigError(`Unknown rule in --rule: ${ruleId}`);
      }
      const applySeverity = (rules: NonNullable<ClaudeLintConfig['rules']>) => {
        const current = rules[ruleId];
        const level = severity as RuleConfig['severity'];
        rules[ruleId] = typeof current === 'object' ? { ...current, severity: level } : level;
      };
      applySeverity(config.rules);
      for (const override of config.overrides ?? []) {
        if (Object.hasOwn(override.rules, ruleId)) applySeverity(override.rules);
      }
      if (options.verbose) {
        logger.info(`Rule override: ${ruleId} -> ${severity}`);
      }
    }
  }
}

/**
 * Load and validate configuration for commands
 * Follows ESLint pattern: all commands load config by default, --no-config to opt-out
 *
 * For commands that load custom rules, use loadConfig() + validateLoadedConfig()
 * separately so custom rules can register before validation.
 *
 * @param options - Command options (config, verbose, debugConfig)
 * @returns Loaded and validated config object (empty if --no-config)
 */
export function loadAndValidateConfig(options: ConfigLoaderOptions): ClaudeLintConfig {
  const config = loadConfig(options);
  if (options.customRules !== false) ensureCustomRulesLoaded(options.projectRoot);
  validateLoadedConfig(config, options);
  return config;
}
