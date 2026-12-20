import { readFileSync, existsSync } from 'fs';
import { basename, join, dirname, resolve } from 'path';
import { trackInput } from '../filesystem/inputs';
import { getConfigDirectory, setConfigDirectory } from './overrides';
import { RuleRegistry } from '../rules/registry';
import { isRuleDeprecated, getReplacementRuleIds } from '../../types/rule';

/** Supported machine and terminal validation formats. */
export const OUTPUT_FORMATS = ['stylish', 'json', 'compact', 'sarif', 'github'] as const;

/** An agent whose files claudelint can check a project for. */
export type TargetAgent = 'claude-code' | 'codex';

/** Every supported target agent. */
export const TARGET_AGENTS: readonly TargetAgent[] = ['claude-code', 'codex'];

/** Targets used when a configuration doesn't set any: Claude Code, as before targets existed. */
export const DEFAULT_TARGETS: readonly TargetAgent[] = ['claude-code'];

/** The configured target agents, or Claude Code when none are set. */
export function resolveTargets(config?: { targets?: TargetAgent[] }): readonly TargetAgent[] {
  return config?.targets && config.targets.length > 0 ? config.targets : DEFAULT_TARGETS;
}

/**
 * Configuration for a single validation rule
 */
export interface RuleConfig {
  /** Rule severity level */
  severity: 'off' | 'warn' | 'error';
  /** Additional rule-specific options */
  options?: Record<string, unknown>;
}

/**
 * File-specific rule overrides
 */
export interface ConfigOverride {
  /** Glob patterns for files this override applies to */
  files: string[];
  /** Rule configurations to apply for matched files */
  rules: Record<string, RuleConfig | 'off' | 'warn' | 'error'>;
}

/**
 * Complete claudelint configuration
 */
export interface ClaudeLintConfig {
  /**
   * Extend one or more base configurations
   *
   * Can be:
   * - Relative path: "./base.json" or "../../.claudelintrc.json"
   * - Node modules package: "claudelint-config-standard" or "@acme/claudelint-config"
   * - Array of configs (merged in order): ["./base.json", "./strict.json"]
   *
   * @example
   * // Single extend
   * { "extends": "../../.claudelintrc.json" }
   *
   * @example
   * // Multiple extends
   * { "extends": ["./base.json", "@acme/claudelint-config"] }
   */
  extends?: string | string[];
  /** Rule configurations (rule-id -> config) */
  rules?: Record<string, RuleConfig | 'off' | 'warn' | 'error'>;
  /** File-specific overrides */
  overrides?: ConfigOverride[];
  /** Glob patterns for files/directories to ignore */
  ignorePatterns?: string[];
  /** Output formatting options */
  output?: {
    format?: 'stylish' | 'json' | 'compact' | 'sarif' | 'github';
    verbose?: boolean;
    color?: boolean;
    collapseRepetitive?: boolean;
  };
  /** Warn about unused disable directives */
  reportUnusedDisableDirectives?: boolean;
  /** Maximum warnings allowed by check-all. Zero fails on the first warning. */
  maxWarnings?: number;
  /**
   * Which project instruction files Claude Code reads, matching its Project instructions
   * setting. The default, 'claude-md-or-agents-md', validates AGENTS.md only where no
   * CLAUDE.md applies. Use 'claude-md-and-agents-md' when Claude Code is set to read both.
   */
  instructionFiles?: 'claude-md-or-agents-md' | 'claude-md-and-agents-md';
  /**
   * Agents the project is set up for. Decides which instruction files are found and which
   * agent-specific checks run. Defaults to ['claude-code'].
   *
   * - 'claude-code': CLAUDE.md files, and AGENTS.md files as Claude Code reads them
   *   (see instructionFiles).
   * - 'codex': in each folder, the AGENTS.override.md or AGENTS.md Codex reads, whatever
   *   CLAUDE.md files exist, and Codex's limit on combined project instructions.
   *
   * @example
   * { "targets": ["claude-code", "codex"] }
   */
  targets?: TargetAgent[];
}

/** Accepted values for the instructionFiles option */
const INSTRUCTION_FILES_VALUES: ReadonlyArray<unknown> = [
  'claude-md-or-agents-md',
  'claude-md-and-agents-md',
];

/**
 * Find configuration file by walking up directory tree
 */
export function findConfigFile(startDir: string): string | null {
  const configNames = ['.claudelintrc.json', 'package.json'];

  let currentDir = startDir;
  const root = '/';

  while (currentDir !== root) {
    for (const configName of configNames) {
      const configPath = join(currentDir, configName);
      trackInput(configPath);
      if (existsSync(configPath)) {
        // If package.json, check if it has claudelint config
        if (configName === 'package.json') {
          try {
            const pkg = JSON.parse(readFileSync(configPath, 'utf-8')) as Record<string, unknown>;
            if (Object.hasOwn(pkg, 'claudelint')) {
              return configPath;
            }
          } catch {
            // Invalid package.json, skip
          }
        } else {
          return configPath;
        }
      }
    }

    // Move up one directory
    const parentDir = dirname(currentDir);
    if (parentDir === currentDir) {
      break; // Reached root
    }
    currentDir = parentDir;
  }

  return null;
}

function configObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// Check containers before merging extends. Spreading an array or a string can
// turn an invalid value into a valid-looking object and hide the original error.
export function prepareConfig(value: unknown, directory: string): ClaudeLintConfig {
  if (!configObject(value)) throw new Error('Configuration must be an object');
  const config = value as ClaudeLintConfig;
  if (config.rules !== undefined && !configObject(config.rules)) {
    throw new Error('rules must be an object');
  }
  if (config.output !== undefined && !configObject(config.output)) {
    throw new Error('output must be an object');
  }
  if (config.overrides !== undefined) {
    if (!Array.isArray(config.overrides)) throw new Error('overrides must be an array');
    config.overrides.forEach((override, index) => {
      if (!configObject(override?.rules)) {
        throw new Error(`Override at index ${index} must contain a rules object`);
      }
    });
  }
  // Inheritance can discard fields or let a child replace them. Validate each
  // input before merging, independently of the project's rule registry.
  const errors = validateConfigFields(config);
  if (errors.length) throw new Error(errors.map(({ message }) => message).join('\n'));
  return setConfigDirectory({ ...config }, directory);
}

/** Read a config from the same snapshot that a migration or validation will use. */
export function parseConfig(content: string, configPath: string): ClaudeLintConfig {
  const data: unknown = JSON.parse(content);
  const value =
    basename(configPath) === 'package.json' && configObject(data)
      ? Object.hasOwn(data, 'claudelint')
        ? data.claudelint
        : {}
      : data;
  return prepareConfig(value, dirname(resolve(configPath)));
}

/** Load configuration from file. */
export function loadConfig(configPath: string): ClaudeLintConfig {
  if (!configPath.endsWith('.json')) {
    throw new Error(
      `Unsupported config file format: ${configPath}. Use .claudelintrc.json instead.`
    );
  }
  return parseConfig(readFileSync(configPath, 'utf-8'), configPath);
}

/**
 * Merge config with defaults
 *
 * Note: The 'extends' field is intentionally not merged.
 * It should be resolved before merging configs.
 */
export function mergeConfig(
  userConfig: ClaudeLintConfig,
  defaults: Partial<ClaudeLintConfig>
): ClaudeLintConfig {
  // The same override object can reach us through multiple parents. Only
  // its last occurrence affects rule precedence. Leave distinct overrides intact.
  const overrides = [...(defaults.overrides ?? []), ...(userConfig.overrides ?? [])];
  return setConfigDirectory(
    {
      // extends is NOT merged - it's resolved before merging
      rules: { ...defaults.rules, ...userConfig.rules },
      overrides: [...new Set(overrides.reverse())].reverse(),
      ignorePatterns: [
        ...new Set([...(defaults.ignorePatterns || []), ...(userConfig.ignorePatterns || [])]),
      ],
      output: { ...defaults.output, ...userConfig.output },
      reportUnusedDisableDirectives:
        userConfig.reportUnusedDisableDirectives ?? defaults.reportUnusedDisableDirectives ?? false,
      maxWarnings: userConfig.maxWarnings ?? defaults.maxWarnings,
      instructionFiles: userConfig.instructionFiles ?? defaults.instructionFiles,
      targets: userConfig.targets ?? defaults.targets,
    },
    getConfigDirectory(userConfig)
  );
}

/**
 * Normalize rule config to full format
 */
export function normalizeRuleConfig(config: RuleConfig | 'off' | 'warn' | 'error'): RuleConfig {
  if (typeof config === 'string') {
    return { severity: config };
  }
  return config;
}

/**
 * Validation error for config
 */
export interface ConfigValidationError {
  message: string;
  ruleId?: string;
  severity: 'error' | 'warning';
}

function validateConfigFields(config: ClaudeLintConfig): ConfigValidationError[] {
  const errors: ConfigValidationError[] = [];

  if (
    config.instructionFiles !== undefined &&
    !INSTRUCTION_FILES_VALUES.includes(config.instructionFiles)
  ) {
    errors.push({
      message:
        "Invalid 'instructionFiles' value: expected 'claude-md-or-agents-md' or " +
        `'claude-md-and-agents-md', got ${JSON.stringify(config.instructionFiles)}`,
      severity: 'error',
    });
  }

  if (config.targets !== undefined) {
    const valid =
      Array.isArray(config.targets) &&
      config.targets.length > 0 &&
      config.targets.every((target) => TARGET_AGENTS.includes(target));
    if (!valid) {
      errors.push({
        message:
          "Invalid 'targets' value: expected a non-empty array of " +
          `${TARGET_AGENTS.map((t) => `'${t}'`).join(' and ')}, got ${JSON.stringify(config.targets)}`,
        severity: 'error',
      });
    }
  }

  // Validate extends field
  if (config.extends !== undefined) {
    if (typeof config.extends === 'string') {
      // Single extend - validate it's not empty
      if (config.extends.trim() === '') {
        errors.push({
          message: `Empty string in 'extends' field. Provide a valid config path or package name.`,
          severity: 'error',
        });
      }
    } else if (Array.isArray(config.extends)) {
      // Array of extends - validate each entry
      if (config.extends.length === 0) {
        errors.push({
          message: `Empty array in 'extends' field. Provide at least one config to extend or remove the field.`,
          severity: 'error',
        });
      }
      for (let i = 0; i < config.extends.length; i++) {
        const ext = config.extends[i];
        if (typeof ext !== 'string') {
          errors.push({
            message: `Invalid extends value at index ${i}: must be a string, got ${typeof ext}`,
            severity: 'error',
          });
        } else if (ext.trim() === '') {
          errors.push({
            message: `Empty string in 'extends' array at index ${i}`,
            severity: 'error',
          });
        }
      }
    } else {
      errors.push({
        message: `Invalid 'extends' value: must be a string or array of strings, got ${typeof config.extends}`,
        severity: 'error',
      });
    }
  }

  if (config.output?.format !== undefined && !OUTPUT_FORMATS.includes(config.output.format)) {
    errors.push({ message: `Invalid output format: ${config.output.format}`, severity: 'error' });
  }
  if (
    config.maxWarnings !== undefined &&
    (!Number.isSafeInteger(config.maxWarnings) || config.maxWarnings < -1)
  ) {
    errors.push({ message: 'maxWarnings must be an integer of -1 or greater', severity: 'error' });
  }
  if (
    config.ignorePatterns !== undefined &&
    (!Array.isArray(config.ignorePatterns) ||
      !config.ignorePatterns.every((pattern) => typeof pattern === 'string'))
  ) {
    errors.push({ message: 'ignorePatterns must be an array of strings', severity: 'error' });
  }

  const flags = {
    reportUnusedDisableDirectives: config.reportUnusedDisableDirectives,
    'output.verbose': config.output?.verbose,
    'output.color': config.output?.color,
    'output.collapseRepetitive': config.output?.collapseRepetitive,
  };
  for (const [key, value] of Object.entries(flags)) {
    if (value !== undefined && typeof value !== 'boolean') {
      errors.push({ message: key + ' must be a boolean', severity: 'error' });
    }
  }
  return errors;
}

/** Validate config against the active rule registry. */
export function validateConfig(config: ClaudeLintConfig): ConfigValidationError[] {
  const errors = validateConfigFields(config);
  if (config.rules) {
    for (const ruleId of Object.keys(config.rules)) {
      if (!RuleRegistry.exists(ruleId)) {
        errors.push({
          message: `Unknown rule: '${ruleId}'. Run 'claudelint list-rules' to see available rules.`,
          ruleId,
          severity: 'error',
        });
      } else {
        // Only warn about deprecated rules that are actually enabled.
        // Rules set to "off" (e.g., by a preset) don't need a deprecation warning.
        const ruleValue = config.rules[ruleId];
        const isOff =
          ruleValue === 'off' || (typeof ruleValue === 'object' && ruleValue?.severity === 'off');
        const rule = RuleRegistry.getRule(ruleId);
        if (rule && isRuleDeprecated(rule) && !isOff) {
          const replacements = getReplacementRuleIds(rule);
          const replacementMsg =
            replacements.length > 0 ? ` Use '${replacements.join("', '")}' instead.` : '';
          errors.push({
            message: `Rule '${ruleId}' is deprecated.${replacementMsg}`,
            ruleId,
            severity: 'warning',
          });
        }
      }
    }
  }

  // Validate overrides
  if (config.overrides !== undefined && !Array.isArray(config.overrides)) {
    errors.push({ message: 'overrides must be an array', severity: 'error' });
  } else if (config.overrides) {
    for (let i = 0; i < config.overrides.length; i++) {
      const override = config.overrides[i];
      if (
        !Array.isArray(override?.files) ||
        !override.files.length ||
        !override.files.every((file) => typeof file === 'string' && file.length)
      ) {
        errors.push({
          message: `Override at index ${i} has no file patterns`,
          severity: 'error',
        });
      }
      if (override?.rules) {
        for (const ruleId of Object.keys(override.rules)) {
          if (!RuleRegistry.exists(ruleId)) {
            errors.push({
              message: `Unknown rule in override: '${ruleId}'`,
              ruleId,
              severity: 'error',
            });
          }
        }
      }
    }
  }

  return errors;
}
