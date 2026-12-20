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
import { CustomRuleLoader } from '../../utils/rules/loader';
import { logger } from './logger';

/**
 * Load custom rules so their IDs are in the registry before config validation.
 * Uses the synchronous load path since jiti (the TypeScript loader) is synchronous.
 */
let customRulesLoaded = false;
export function ensureCustomRulesLoaded(root = process.cwd()): void {
  if (customRulesLoaded) return;
  customRulesLoaded = true;

  const loader = new CustomRuleLoader({
    customRulesPath: '.claudelint/rules',
    enableCustomRules: true,
  });

  loader.loadCustomRulesSync(root);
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
export function loadConfig(options: ConfigLoaderOptions): ClaudeLintConfig {
  // Skip config loading if --no-config flag is set (Commander sets config to false)
  if (options.config === false) {
    if (options.verbose || options.debugConfig) {
      logger.info('Skipping config file (--no-config)');
    }
    return {};
  }

  let config: ClaudeLintConfig = {};
  const projectRoot = options.projectRoot ?? process.cwd();

  // Load from explicit path or auto-discover
  if (options.config) {
    if (options.debugConfig) {
      logger.info(`[Config Debug] Loading config from: ${options.config}`);
    }
    try {
      config = loadConfigWithExtends(options.config);
      if (options.verbose || options.debugConfig) {
        logger.info(`Using config file: ${options.config}`);
      }
      if (options.debugConfig) {
        logger.info('[Config Debug] Loaded config (with extends resolved):');
        logger.log(JSON.stringify(config, null, 2));
      }
    } catch (error: unknown) {
      logger.error(`Error loading config file: ${options.config}`);
      logger.error(error instanceof Error ? error.message : String(error));
      process.exit(2);
    }
  } else {
    if (options.debugConfig) {
      logger.info(`[Config Debug] Searching for config file from: ${projectRoot}`);
    }
    const configPath = findConfigFile(projectRoot);
    if (configPath) {
      if (options.debugConfig) {
        logger.info(`[Config Debug] Found config file: ${configPath}`);
      }
      try {
        config = loadConfigWithExtends(configPath);
        if (options.verbose || options.debugConfig) {
          logger.info(`Using config file: ${configPath}`);
        }
        if (options.debugConfig) {
          logger.info('[Config Debug] Loaded config (with extends resolved):');
          logger.log(JSON.stringify(config, null, 2));
        }
      } catch (error: unknown) {
        logger.error(`Error loading config file: ${configPath}`);
        logger.error(error instanceof Error ? error.message : String(error));
        process.exit(2);
      }
    } else {
      // No config file found — load a built-in preset as default
      const presetName = options.preset || 'recommended';
      const presetPath = getBuiltinPresetPath(presetName);
      if (!presetPath) throw new ConfigError(`Unknown preset: ${presetName}`);
      config = loadConfigWithExtends(presetPath);
      if (options.verbose || options.debugConfig) {
        logger.info(`No config file found, using claudelint:${presetName} preset`);
      }
    }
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
  if (configErrors.length > 0) {
    logger.newline();
    logger.error('Configuration validation errors:');
    for (const error of configErrors) {
      const prefix = error.severity === 'error' ? '✗ Error:' : '! Warning:';
      logger.error(`${prefix} ${error.message}`);
    }
    const hasErrors = configErrors.some((e) => e.severity === 'error');
    if (hasErrors) {
      logger.newline();
      if (options.customRules === false && configErrors.some((error) => error.ruleId)) {
        logger.error(
          options.inspecting
            ? 'Pass --custom-rules to load project rules from a trusted project.'
            : 'With --no-custom-rules, use --config <path> with built-in rules only.'
        );
      }
      logger.error('Please fix configuration errors before continuing.');
      process.exit(2);
    }
    logger.newline();
  }

  // Validate all rule options early (ESLint pattern: fail fast before running validators)
  try {
    validateAllRuleOptions(config);
  } catch (error) {
    if (error instanceof ConfigError) {
      logger.newline();
      logger.error('Configuration error:');
      logger.error(error.message);
      logger.newline();
      logger.error('Please fix your .claudelintrc.json file and try again.');
      process.exit(2);
    }
    throw error; // Re-throw unexpected errors
  }

  // Apply --rule CLI overrides (highest precedence)
  if (options.rule && options.rule.length > 0) {
    if (!config.rules) config.rules = {};
    for (const ruleOverride of options.rule) {
      const colonIdx = ruleOverride.lastIndexOf(':');
      if (colonIdx === -1) {
        logger.error(`Invalid --rule format: "${ruleOverride}". Expected "rule-id:severity"`);
        process.exit(2);
      }
      const ruleId = ruleOverride.slice(0, colonIdx);
      const severity = ruleOverride.slice(colonIdx + 1);
      if (!['off', 'warn', 'error'].includes(severity)) {
        logger.error(
          `Invalid severity "${severity}" in --rule "${ruleOverride}". Use off, warn, or error.`
        );
        process.exit(2);
      }
      if (!RuleRegistry.exists(ruleId)) {
        logger.error(`Unknown rule in --rule: ${ruleId}`);
        process.exit(2);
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
