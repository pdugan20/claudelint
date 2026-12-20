import {
  ClaudeLintConfig,
  findConfigFile,
  loadConfig,
  mergeConfig,
  normalizeRuleConfig,
  validateConfig,
  resolveTargets,
} from '../../src/utils/config/types';
import { loadConfigWithExtends } from '../../src/utils/config/extends';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { setupTestDir } from '../helpers/test-utils';

describe('Configuration utilities', () => {
  const { getTestDir } = setupTestDir();

  describe('findConfigFile', () => {
    it('should find .claudelintrc.json', async () => {
      const testDir = getTestDir();
      const configPath = join(testDir, '.claudelintrc.json');
      await writeFile(configPath, JSON.stringify({ rules: {} }));

      const found = findConfigFile(testDir);
      expect(found).toBe(configPath);
    });

    it('should find config in parent directory', async () => {
      const testDir = getTestDir();
      const subDir = join(testDir, 'subdir');
      await mkdir(subDir);

      const configPath = join(testDir, '.claudelintrc.json');
      await writeFile(configPath, JSON.stringify({ rules: {} }));

      const found = findConfigFile(subDir);
      expect(found).toBe(configPath);
    });

    it('should return null if no config found', () => {
      const testDir = getTestDir();
      const found = findConfigFile(testDir);
      expect(found).toBeNull();
    });

    it('should find claudelint config in package.json', async () => {
      const testDir = getTestDir();
      const pkgPath = join(testDir, 'package.json');
      await writeFile(
        pkgPath,
        JSON.stringify({
          name: 'test',
          claudelint: {
            rules: {
              'size-warning': 'off',
            },
          },
        })
      );

      const found = findConfigFile(testDir);
      expect(found).toBe(pkgPath);
    });
  });

  describe('loadConfig', () => {
    it.each(
      [
        [],
        { rules: [] },
        { rules: null },
        { output: 'json' },
        { overrides: [{ files: ['CLAUDE.md'] }] },
        { overrides: [{ files: ['CLAUDE.md'], rules: [] }] },
        { extends: 'claudelint:recommended', ignorePatterns: 'docs' },
      ].map((value) => ({ value }))
    )('rejects malformed configuration before it can be merged: %j', async ({ value }) => {
      const file = join(getTestDir(), '.claudelintrc.json');
      await writeFile(file, JSON.stringify(value));
      expect(() => loadConfig(file)).toThrow(/object|array/);
    });

    it('only reads the claudelint key from an exact package.json basename', async () => {
      const parent = join(getTestDir(), 'shared-package.json');
      const child = join(getTestDir(), 'child.json');
      const rules = { 'claude-md-import-missing': 'warn' };
      await writeFile(parent, JSON.stringify({ rules }));
      await writeFile(child, JSON.stringify({ extends: './shared-package.json' }));
      expect(loadConfig(parent).rules).toEqual(rules);
      expect(loadConfigWithExtends(child).rules).toEqual(rules);
    });

    it.each([
      { extends: [] },
      { reportUnusedDisableDirectives: 'false' },
      { output: { color: 'false' } },
      { output: { verbose: 0 } },
      { output: { collapseRepetitive: null } },
    ])('rejects malformed fields before inheritance can hide them: %j', async (config) => {
      const parent = join(getTestDir(), 'base.json');
      const child = join(getTestDir(), 'child.json');
      await writeFile(parent, JSON.stringify(config));
      await writeFile(child, JSON.stringify({ extends: './base.json', output: { color: true } }));
      expect(() => loadConfigWithExtends(child)).toThrow(/extends|boolean/);
      expect(validateConfig(config as unknown as ClaudeLintConfig)).toEqual(
        expect.arrayContaining([expect.objectContaining({ severity: 'error' })])
      );
    });

    it('should load JSON config', async () => {
      const testDir = getTestDir();
      const configPath = join(testDir, '.claudelintrc.json');
      const config = {
        rules: {
          'size-warning': 'off',
          'missing-changelog': 'warn',
        },
      };
      await writeFile(configPath, JSON.stringify(config));

      const loaded = loadConfig(configPath);
      expect(loaded).toEqual(config);
    });

    it('should load config from package.json', async () => {
      const testDir = getTestDir();
      const pkgPath = join(testDir, 'package.json');
      const config = {
        rules: {
          'size-warning': 'off',
        },
      };
      await writeFile(
        pkgPath,
        JSON.stringify({
          name: 'test',
          claudelint: config,
        })
      );

      const loaded = loadConfig(pkgPath);
      expect(loaded).toEqual(config);
    });
  });

  describe('mergeConfig', () => {
    it('should merge user config with defaults', () => {
      const userConfig = {
        rules: {
          'size-warning': 'off' as const,
        },
      };

      const defaults = {
        rules: {
          'size-warning': 'warn' as const,
          'missing-changelog': 'warn' as const,
        },
        output: {
          verbose: false,
        },
      };

      const merged = mergeConfig(userConfig, defaults);

      expect(merged.rules).toEqual({
        'size-warning': 'off',
        'missing-changelog': 'warn',
      });
    });

    it('inherits instructionFiles from the extended config', () => {
      const merged = mergeConfig({}, { instructionFiles: 'claude-md-and-agents-md' });

      expect(merged.instructionFiles).toBe('claude-md-and-agents-md');
    });
  });

  describe('validateConfig', () => {
    it('accepts claude-code and codex targets', () => {
      expect(validateConfig({ targets: ['claude-code'] })).toEqual([]);
      expect(validateConfig({ targets: ['claude-code', 'codex'] })).toEqual([]);
      expect(validateConfig({ targets: ['codex'] })).toEqual([]);
    });

    it('rejects an empty or unknown targets value', () => {
      for (const targets of [[], ['cursor'], 'codex']) {
        const errors = validateConfig({
          targets: targets as unknown as ClaudeLintConfig['targets'],
        });
        expect(errors).toEqual([
          expect.objectContaining({
            severity: 'error',
            message: expect.stringContaining("Invalid 'targets' value"),
          }),
        ]);
      }
    });

    it('keeps targets from an extended config and defaults to Claude Code', () => {
      expect(mergeConfig({}, { targets: ['claude-code', 'codex'] }).targets).toEqual([
        'claude-code',
        'codex',
      ]);
      expect(resolveTargets(mergeConfig({}, {}))).toEqual(['claude-code']);
    });

    it('accepts both instructionFiles values', () => {
      expect(validateConfig({ instructionFiles: 'claude-md-or-agents-md' })).toEqual([]);
      expect(validateConfig({ instructionFiles: 'claude-md-and-agents-md' })).toEqual([]);
    });

    it('rejects an unknown instructionFiles value', () => {
      const errors = validateConfig({
        instructionFiles: 'claude-md' as ClaudeLintConfig['instructionFiles'],
      });

      expect(errors).toEqual([
        expect.objectContaining({
          severity: 'error',
          message: expect.stringContaining("Invalid 'instructionFiles' value") as string,
        }),
      ]);
    });
  });

  describe('normalizeRuleConfig', () => {
    it('should normalize string to RuleConfig', () => {
      const normalized = normalizeRuleConfig('warn');
      expect(normalized).toEqual({ severity: 'warn' });
    });

    it('should pass through RuleConfig object', () => {
      const config = { severity: 'error' as const, options: { max: 100 } };
      const normalized = normalizeRuleConfig(config);
      expect(normalized).toEqual(config);
    });
  });
});
