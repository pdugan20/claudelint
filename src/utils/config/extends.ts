/**
 * Configuration inheritance (extends) implementation
 *
 * This module implements config resolution with the extends field,
 * allowing configs to inherit from other configs (similar to ESLint).
 */

import { existsSync, realpathSync } from 'fs';
import { resolve, dirname, join, basename } from 'path';
import { setConfigDirectory, getConfigDirectory } from './overrides';
import { ClaudeLintConfig, loadConfig, mergeConfig } from './types';
import { ConfigError } from './resolver';
import { trackInput } from '../filesystem/inputs';

/**
 * Built-in preset mappings
 *
 * Maps claudelint: prefixed names to their bundled JSON preset files.
 * These ship in the presets/ directory of the npm package.
 */
const BUILTIN_PRESETS: Record<string, string> = {
  'claudelint:recommended': join(__dirname, '../../../presets/recommended.json'),
  'claudelint:strict': join(__dirname, '../../../presets/strict.json'),
  'claudelint:all': join(__dirname, '../../../presets/all.json'),
};

/**
 * Get the path to a built-in preset by name
 *
 * @param name - Short preset name (e.g., 'recommended', 'all')
 * @returns Absolute path to preset JSON, or undefined if not found
 */
export function getBuiltinPresetPath(name: string): string | undefined {
  return BUILTIN_PRESETS[`claudelint:${name}`];
}

/**
 * Resolve extends path to absolute file path
 *
 * @param extendsValue - Value from extends field (relative path or package name)
 * @param fromDir - Directory containing the config file
 * @returns Absolute path to extended config
 * @throws ConfigError if config not found
 *
 * @example
 * // Relative path
 * resolveConfigPath('./base.json', '/path/to/dir')
 * // => '/path/to/base.json'
 *
 * @example
 * // Node modules package
 * resolveConfigPath('claudelint-config-standard', '/path')
 * // => '/path/node_modules/claudelint-config-standard/index.json'
 */
export function resolveConfigPath(extendsValue: string, fromDir: string): string {
  // Built-in presets (claudelint:recommended, claudelint:all)
  if (extendsValue.startsWith('claudelint:')) {
    const presetPath = BUILTIN_PRESETS[extendsValue];
    if (!presetPath) {
      throw new ConfigError(
        `Unknown built-in preset: ${extendsValue}\n` +
          `Available presets: ${Object.keys(BUILTIN_PRESETS).join(', ')}`
      );
    }
    return presetPath;
  }

  // Relative paths (starts with ./ or ../)
  if (extendsValue.startsWith('./') || extendsValue.startsWith('../')) {
    const resolved = resolve(fromDir, extendsValue);

    trackInput(resolved);
    if (!existsSync(resolved)) {
      throw new ConfigError(
        `Extended config not found: ${extendsValue}\n` +
          `Resolved to: ${resolved}\n` +
          `Referenced from: ${fromDir}`
      );
    }

    return resolved;
  }

  // Node modules packages
  try {
    // Try to resolve as a module
    return require.resolve(extendsValue, { paths: [fromDir] });
  } catch {
    throw new ConfigError(
      `Extended config package not found: ${extendsValue}\n` +
        `Make sure the package is installed: npm install --save-dev ${extendsValue}\n` +
        `Referenced from: ${fromDir}`
    );
  }
}

/**
 * Load config with extends resolution
 *
 * Recursively loads and merges extended configs. Detects circular dependencies.
 *
 * @param configPath - Path to config file
 * @param visited - Set of visited paths (for circular detection)
 * @returns Fully resolved config with all extends merged
 * @throws ConfigError on circular dependency
 *
 * @example
 * ```typescript
 * const config = loadConfigWithExtends('/path/to/child.json');
 * // Returns merged config: base -> extended -> current
 * ```
 */
export function loadConfigWithExtends(
  configPath: string,
  visited: Set<string> = new Set()
): ClaudeLintConfig {
  return createConfigLoader()(configPath, visited);
}

/** A check of multiple packages can share immutable parents. Each caller
 * receives its own copy because CLI rule overrides modify the result. */
export function createConfigLoader() {
  const resolved = new Map<string, ClaudeLintConfig>();
  return (configPath: string, visited: Set<string> = new Set()): ClaudeLintConfig => {
    const active = new Set(visited);

    function visit(path: string): ClaudeLintConfig {
      // Resolving ".." lexically can skip a directory symlink and select
      // an unrelated config. Preserve the original path for the file read.
      const directory = dirname(path);
      const normalized = directory.split(/[\\/]/).includes('..')
        ? join(realpathSync.native(directory), basename(path))
        : resolve(path);
      const prior = resolved.get(normalized);
      if (prior) return prior;
      if (active.has(normalized)) {
        const chain = [...active, normalized];
        throw new ConfigError(
          `Circular dependency detected in config extends:\n` +
            chain.map((p, i) => `  ${i + 1}. ${p}`).join('\n')
        );
      }

      active.add(normalized);
      trackInput(normalized);
      const config = setConfigDirectory(loadConfig(path), dirname(normalized));
      let result = config;
      if (config.extends) {
        const entries = Array.isArray(config.extends) ? config.extends : [config.extends];
        let base: ClaudeLintConfig | undefined;
        for (const entry of entries) {
          const parent = visit(resolveConfigPath(entry, dirname(normalized)));
          // Later parents win. mergeConfig gives priority to its first argument.
          base = base ? mergeConfig(parent, base) : parent;
        }
        result = mergeConfig(config, base ?? {});
      }
      active.delete(normalized);
      resolved.set(normalized, result);
      return result;
    }

    const loaded = visit(configPath);
    return setConfigDirectory(structuredClone(loaded), getConfigDirectory(loaded));
  };
}
