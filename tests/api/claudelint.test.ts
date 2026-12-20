/**
 * Tests for ClaudeLint class
 *
 * Tests for the programmatic API
 */

import * as files from '../../src/utils/filesystem/files';
import { ClaudeLint } from '../../src/api/claudelint';
import { LintResult } from '../../src/api/types';
import { readFileSync, writeFileSync, mkdirSync, rmSync, symlinkSync } from 'fs';
import { join } from 'path';
import { pathToFileURL } from 'url';
import { tmpdir } from 'os';

describe('ClaudeLint', () => {
  let tempDir: string;

  beforeEach(() => {
    // Create temp directory outside the project tree
    tempDir = join(tmpdir(), `claudelint-api-test-${Date.now()}`);
    mkdirSync(tempDir, { recursive: true });
  });

  afterEach(() => {
    // Clean up temp directory
    if (tempDir) {
      try {
        rmSync(tempDir, { recursive: true, force: true });
      } catch (error) {
        // Ignore cleanup errors
      }
    }
  });

  it('validates prefixed skill fields on disk and in memory without shifting fixes', async () => {
    const filePath = 'skills/demo/SKILL.md';
    const path = join(tempDir, filePath);
    const source = '\uFEFF---\r\n"name": "other"\r\n"description": Bad\r\n---\r\n\r\n# Demo\r\n';
    mkdirSync(join(tempDir, 'skills/demo'), { recursive: true });
    writeFileSync(path, source);
    const api = new ClaudeLint({
      cwd: tempDir,
      config: { rules: { 'skill-name-directory-mismatch': 'warn', 'skill-description': 'error' } },
      fix: true,
    });
    const [disk] = await api.lintFiles([filePath]);
    const [text] = await api.lintText(source, { filePath });
    const expected = source.replace('"other"', '"demo"');
    for (const result of [disk, text]) {
      expect(result.messages).toContainEqual(
        expect.objectContaining({ ruleId: 'skill-description', line: 3 })
      );
      expect(result.source).toBe(source);
      expect(result.output).toBe(expected);
    }
    await ClaudeLint.outputFixes([disk]);
    expect(readFileSync(path, 'utf8')).toBe(expected);
  });

  it('preserves a failing fix predicate in disk and text validation', async () => {
    const path = 'skills/demo/SKILL.md';
    const source =
      '---\nname: other\ndescription: Demonstrates how to run this skill.\n---\n\n# Demo\n';
    mkdirSync(join(tempDir, 'skills/demo'), { recursive: true });
    writeFileSync(join(tempDir, path), source);
    const failure = new Error('selection failed');
    const api = new ClaudeLint({
      cwd: tempDir,
      config: { rules: { 'skill-name-directory-mismatch': 'warn' } },
      fix: () => {
        throw failure;
      },
    });
    await expect(api.lintText(source, { filePath: path })).rejects.toBe(failure);
    await expect(api.lintFiles([path])).rejects.toBe(failure);
  });

  it('discovers Codex readers once per lintFiles call and refreshes on the next call', async () => {
    for (const dir of ['a', 'b', 'c']) {
      mkdirSync(join(tempDir, dir));
      writeFileSync(join(tempDir, dir, 'AGENTS.md'), '# Guide\n' + 'x'.repeat(33000));
    }
    const api = new ClaudeLint({
      cwd: tempDir,
      config: { targets: ['codex'], rules: { 'claude-md-codex-size': 'warn' } },
    });
    const discover = jest.spyOn(files, 'findAgentsMdFiles');
    try {
      const check = async () =>
        (await api.lintFiles(['**/AGENTS.md'])).map((r) =>
          r.messages.some((m) => m.ruleId === 'claude-md-codex-size')
        );
      expect(await check()).toEqual([true, true, true]);
      expect(discover).toHaveBeenCalledTimes(1);
      writeFileSync(join(tempDir, 'b', 'AGENTS.override.md'), '# Override\n');
      expect(await check()).toEqual([true, false, true]);
      expect(discover).toHaveBeenCalledTimes(2);
    } finally {
      discover.mockRestore();
    }
  });

  it('shares import reads across lintFiles roots and starts over on each call', async () => {
    const api = new ClaudeLint({
      cwd: tempDir,
      config: { rules: { 'claude-md-import-missing': 'error' } },
    });
    const shared = join(tempDir, 'shared.md');
    writeFileSync(shared, '@missing.md');
    writeFileSync(
      join(tempDir, 'CLAUDE.md'),
      '<!-- claudelint-disable-next-line claude-md-import-missing -->\n@shared.md'
    );
    writeFileSync(join(tempDir, 'CLAUDE.local.md'), '@shared.md');
    const read = jest.spyOn(files, 'readFileContent');
    try {
      const check = async () =>
        (await api.lintFiles(['CLAUDE*.md'])).flatMap((r) =>
          r.messages
            .filter((m) => m.ruleId === 'claude-md-import-missing')
            .map((m) => [r.filePath, m.line])
        );
      expect(await check()).toEqual([[join(tempDir, 'CLAUDE.local.md'), 1]]);
      expect(read.mock.calls.filter(([path]) => path === shared)).toHaveLength(1);
      writeFileSync(shared, '# Updated');
      expect(await check()).toEqual([]);
      expect(read.mock.calls.filter(([path]) => path === shared)).toHaveLength(2);
    } finally {
      read.mockRestore();
    }
  });

  it('checks a shared input again when it changes between instruction roots', async () => {
    const shared = join(tempDir, 'shared.md');
    writeFileSync(shared, '# Original');
    writeFileSync(join(tempDir, 'CLAUDE.md'), '@shared.md');
    writeFileSync(join(tempDir, 'CLAUDE.local.md'), '@shared.md');
    const api = new ClaudeLint({
      cwd: tempDir,
      config: { rules: { 'claude-md-import-missing': 'error' } },
      onProgress(_file, index) {
        if (index === 2) writeFileSync(shared, '@removed.md');
      },
    });
    const results = await api.lintFiles(['CLAUDE*.md']);
    const missing = results.map((r) =>
      r.messages.some((m) => m.ruleId === 'claude-md-import-missing')
    );
    expect(missing).toEqual([false, true]);
  });

  it('checks nested references from the API project root on independent concurrent runs', async () => {
    const present = join(tempDir, 'present');
    const missing = join(tempDir, 'missing');
    mkdirSync(join(present, 'src'), { recursive: true });
    mkdirSync(missing);
    writeFileSync(join(present, 'src/app.ts'), '');
    const check = async (cwd: string) => {
      const api = new ClaudeLint({
        cwd,
        config: { rules: { 'claude-md-file-reference-invalid': 'error' } },
      });
      const [result] = await api.lintText('See `src/app.ts`.\n', { filePath: 'docs/CLAUDE.md' });
      return result.messages.filter((m) => m.ruleId === 'claude-md-file-reference-invalid');
    };
    const before = process.cwd();
    const [found, absent] = await Promise.all([check(present), check(missing)]);
    expect(found).toEqual([]);
    expect(absent).toHaveLength(1);
    expect(process.cwd()).toBe(before);
  });

  describe('constructor', () => {
    it('should create instance with default options', () => {
      const cwd = jest.spyOn(process, 'cwd').mockReturnValue(tempDir);
      try {
        expect(new ClaudeLint()).toBeInstanceOf(ClaudeLint);
      } finally {
        cwd.mockRestore();
      }
    });

    it('should accept custom cwd option', () => {
      const linter = new ClaudeLint({ cwd: '/custom/path' });
      expect(linter).toBeInstanceOf(ClaudeLint);
    });

    it('should accept fix option', () => {
      const linter = new ClaudeLint({ cwd: tempDir, fix: true });
      expect(linter).toBeInstanceOf(ClaudeLint);
    });

    it('should accept cache options', () => {
      const linter = new ClaudeLint({
        cwd: tempDir,
        cache: true,
        cacheLocation: '.custom-cache',
      });
      expect(linter).toBeInstanceOf(ClaudeLint);
    });

    it('should accept explicit config option', () => {
      const linter = new ClaudeLint({
        config: {
          rules: {
            'claude-md-size': 'error',
          },
        },
      });
      expect(linter).toBeInstanceOf(ClaudeLint);
    });

    it('should accept progress callbacks', () => {
      const onStart = jest.fn();
      const onProgress = jest.fn();
      const onComplete = jest.fn();

      const linter = new ClaudeLint({
        cwd: tempDir,
        onStart,
        onProgress,
        onComplete,
      });

      expect(linter).toBeInstanceOf(ClaudeLint);
    });
  });

  describe('configuration loading', () => {
    it('rejects unknown rule IDs and invalid output settings in the public API', () => {
      expect(() => new ClaudeLint({ config: { rules: { 'not-a-rule': 'warn' } } })).toThrow(
        /not-a-rule/
      );
      writeFileSync(join(tempDir, '.claudelintrc.json'), '{"output":{"format":"jsn"}}');
      expect(() => new ClaudeLint({ cwd: tempDir })).toThrow(/format.*jsn/);
    });

    it('rejects invalid severities before they can hide diagnostics', () => {
      const configPath = join(tempDir, '.claudelintrc.json');
      writeFileSync(configPath, '{"rules":{"claude-md-size":"erorr"}}');
      expect(() => new ClaudeLint({ cwd: tempDir })).toThrow(/severity.*claude-md-size/i);
    });
    it('should use provided config when specified', () => {
      const config = {
        rules: {
          'claude-md-size': 'warn' as const,
        },
      };

      const linter = new ClaudeLint({ config });
      expect(linter).toBeInstanceOf(ClaudeLint);
    });

    it('should load config from file when overrideConfigFile specified', () => {
      // Create a config file
      const configPath = join(tempDir, '.claudelintrc.json');
      writeFileSync(
        configPath,
        JSON.stringify({
          rules: {
            'claude-md-size': 'error',
          },
        })
      );

      const linter = new ClaudeLint({
        cwd: tempDir,
        overrideConfigFile: configPath,
      });

      expect(linter).toBeInstanceOf(ClaudeLint);
    });

    it('should throw error if config file does not exist', () => {
      expect(() => {
        new ClaudeLint({
          cwd: tempDir,
          overrideConfigFile: '/nonexistent/config.json',
        });
      }).toThrow();
    });

    it('should use default config when no config provided', () => {
      const linter = new ClaudeLint({ cwd: tempDir });
      expect(linter).toBeInstanceOf(ClaudeLint);
    });
  });

  describe('lintFiles', () => {
    it('should return empty array for no matching files when errorOnUnmatchedPattern is false', async () => {
      const linter = new ClaudeLint({ cwd: tempDir, errorOnUnmatchedPattern: false });
      const results = await linter.lintFiles(['nonexistent/**/*.md']);

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBe(0);
    });

    it('should throw error for no matching files when errorOnUnmatchedPattern is true (default)', async () => {
      const linter = new ClaudeLint({ cwd: tempDir });

      await expect(linter.lintFiles(['nonexistent/**/*.md'])).rejects.toThrow(
        'No files matching patterns: nonexistent/**/*.md'
      );
    });

    it('should lint matching files', async () => {
      // Create a test file
      const testFile = join(tempDir, 'test.md');
      writeFileSync(testFile, '# Test\n\nSome content');

      const linter = new ClaudeLint({ cwd: tempDir });
      const results = await linter.lintFiles(['*.md']);

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);

      // Check result structure
      const result = results[0];
      expect(result).toHaveProperty('filePath');
      expect(result).toHaveProperty('messages');
      expect(result).toHaveProperty('errorCount');
      expect(result).toHaveProperty('warningCount');
      expect(result.messages).toBeInstanceOf(Array);
    });

    it('should call progress callbacks', async () => {
      // Create test files
      writeFileSync(join(tempDir, 'file1.md'), '# File 1');
      writeFileSync(join(tempDir, 'file2.md'), '# File 2');

      const onStart = jest.fn();
      const onProgress = jest.fn();
      const onComplete = jest.fn();

      const linter = new ClaudeLint({
        cwd: tempDir,
        onStart,
        onProgress,
        onComplete,
      });

      await linter.lintFiles(['*.md']);

      expect(onStart).toHaveBeenCalledTimes(1);
      expect(onStart).toHaveBeenCalledWith(2); // 2 files

      expect(onProgress).toHaveBeenCalled();
      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(onComplete).toHaveBeenCalledWith(expect.any(Array));
    });

    it('should return LintResult objects with correct structure', async () => {
      // Create a test file
      writeFileSync(join(tempDir, 'test.md'), '# Test File\n\nContent here');

      const linter = new ClaudeLint({ cwd: tempDir });
      const results = await linter.lintFiles(['*.md']);

      expect(results.length).toBeGreaterThan(0);

      const result = results[0];

      // Verify LintResult structure
      expect(result).toHaveProperty('filePath');
      expect(result).toHaveProperty('messages');
      expect(result).toHaveProperty('suppressedMessages');
      expect(result).toHaveProperty('errorCount');
      expect(result).toHaveProperty('warningCount');
      expect(result).toHaveProperty('fixableErrorCount');
      expect(result).toHaveProperty('fixableWarningCount');

      // Verify types
      expect(typeof result.filePath).toBe('string');
      expect(Array.isArray(result.messages)).toBe(true);
      expect(Array.isArray(result.suppressedMessages)).toBe(true);
      expect(typeof result.errorCount).toBe('number');
      expect(typeof result.warningCount).toBe('number');
    });
  });

  describe('loadFormatter', () => {
    it('should load built-in stylish formatter', async () => {
      const linter = new ClaudeLint({ cwd: tempDir });
      const formatter = await linter.loadFormatter('stylish');

      expect(formatter).toBeDefined();
      expect(typeof formatter.format).toBe('function');
    });

    it('should load built-in json formatter', async () => {
      const linter = new ClaudeLint({ cwd: tempDir });
      const formatter = await linter.loadFormatter('json');

      expect(formatter).toBeDefined();
      expect(typeof formatter.format).toBe('function');
    });

    it('should load built-in compact formatter', async () => {
      const linter = new ClaudeLint({ cwd: tempDir });
      const formatter = await linter.loadFormatter('compact');

      expect(formatter).toBeDefined();
      expect(typeof formatter.format).toBe('function');
    });

    it.each(['stylish', 'github', 'sarif'])(
      'respects the configured cwd without shortening sibling paths for %s',
      async (name) => {
        const formatter = await new ClaudeLint({ cwd: tempDir + '/' }).loadFormatter(name);
        const sibling = join(tempDir + '2', 'CLAUDE.md');
        const paths = [join(tempDir, 'docs #1', 'CLAUDE.md'), sibling];
        const results: LintResult[] = paths.map((filePath) => ({
          filePath,
          messages: [
            {
              ruleId: 'claude-md-import-missing',
              message: 'missing',
              line: 2,
              severity: 'error',
              importLocation: { file: join(tempDir, 'notes %.md'), line: 4 },
            },
          ],
          suppressedMessages: [],
          errorCount: 1,
          warningCount: 0,
          fixableErrorCount: 0,
          fixableWarningCount: 0,
        }));
        const output = formatter.format(results);
        if (name === 'sarif') {
          const [child, other] = JSON.parse(output).runs[0].results;
          expect(child.locations[0].physicalLocation.artifactLocation.uri).toBe(
            pathToFileURL(paths[0]).href
          );
          expect(child.relatedLocations[0].physicalLocation.artifactLocation.uri).toBe(
            pathToFileURL(join(tempDir, 'notes %.md')).href
          );
          expect(other.locations[0].physicalLocation.artifactLocation.uri).toBe(
            pathToFileURL(sibling).href
          );
        } else {
          expect(output).toContain(
            name === 'github'
              ? 'file=' + paths[0].replace(/:/g, '%3A')
              : '\n' + join('docs #1', 'CLAUDE.md')
          );
          expect(output).toContain(name === 'github' ? sibling.replace(/:/g, '%3A') : sibling);
        }
      }
    );

    it('should load built-in sarif formatter', async () => {
      const linter = new ClaudeLint({ cwd: tempDir });
      const formatter = await linter.loadFormatter('sarif');

      expect(formatter).toBeDefined();
      expect(typeof formatter.format).toBe('function');

      // Verify SARIF output structure
      const results: LintResult[] = [
        {
          filePath: '/test/file.md',
          messages: [{ ruleId: 'test-rule', severity: 'error', message: 'Test error', line: 1 }],
          suppressedMessages: [],
          errorCount: 1,
          warningCount: 0,
          fixableErrorCount: 0,
          fixableWarningCount: 0,
        },
      ];

      const output = formatter.format(results);
      const sarif = JSON.parse(output);

      expect(sarif.version).toBe('2.1.0');
      expect(sarif.runs).toHaveLength(1);
      expect(sarif.runs[0].tool.driver.name).toBe('claudelint');
      expect(sarif.runs[0].results).toHaveLength(1);
      expect(sarif.runs[0].results[0].ruleId).toBe('test-rule');
      expect(sarif.runs[0].results[0].level).toBe('error');
    });

    it('should load built-in github formatter', async () => {
      const linter = new ClaudeLint({ cwd: tempDir });
      const formatter = await linter.loadFormatter('github');

      expect(formatter).toBeDefined();
      expect(typeof formatter.format).toBe('function');
    });

    it('should cache loaded formatters', async () => {
      const linter = new ClaudeLint({ cwd: tempDir });

      const formatter1 = await linter.loadFormatter('stylish');
      const formatter2 = await linter.loadFormatter('stylish');

      // Should return the same instance from cache
      expect(formatter1).toBe(formatter2);
    });
  });

  describe('static methods', () => {
    describe('getErrorResults', () => {
      it('should filter results to only errors', () => {
        const results: LintResult[] = [
          {
            filePath: '/file1.md',
            messages: [],
            suppressedMessages: [],
            errorCount: 2,
            warningCount: 0,
            fixableErrorCount: 0,
            fixableWarningCount: 0,
          },
          {
            filePath: '/file2.md',
            messages: [],
            suppressedMessages: [],
            errorCount: 0,
            warningCount: 3,
            fixableErrorCount: 0,
            fixableWarningCount: 0,
          },
          {
            filePath: '/file3.md',
            messages: [],
            suppressedMessages: [],
            errorCount: 1,
            warningCount: 1,
            fixableErrorCount: 0,
            fixableWarningCount: 0,
          },
        ];

        const errors = ClaudeLint.getErrorResults(results);

        expect(errors.length).toBe(2);
        expect(errors[0].filePath).toBe('/file1.md');
        expect(errors[1].filePath).toBe('/file3.md');
      });

      it('should return empty array if no errors', () => {
        const results: LintResult[] = [
          {
            filePath: '/file1.md',
            messages: [],
            suppressedMessages: [],
            errorCount: 0,
            warningCount: 3,
            fixableErrorCount: 0,
            fixableWarningCount: 0,
          },
        ];

        const errors = ClaudeLint.getErrorResults(results);
        expect(errors.length).toBe(0);
      });
    });

    describe('findConfigFile', () => {
      it('should find config file in directory', async () => {
        // Create a config file
        writeFileSync(join(tempDir, '.claudelintrc.json'), JSON.stringify({ rules: {} }));

        const configPath = await ClaudeLint.findConfigFile(tempDir);

        expect(configPath).toBeTruthy();
        expect(configPath).toContain('.claudelintrc.json');
      });

      it('should return null if no config file found', async () => {
        const configPath = await ClaudeLint.findConfigFile(tempDir);
        expect(configPath).toBeNull();
      });
    });

    describe('getVersion', () => {
      it('should return version string', () => {
        const version = ClaudeLint.getVersion();

        expect(typeof version).toBe('string');
        expect(version).toMatch(/^\d+\.\d+\.\d+/);
      });
    });

    describe('getWarningResults', () => {
      it('should filter results to only warnings', () => {
        const results: LintResult[] = [
          {
            filePath: 'file1.md',
            messages: [],
            suppressedMessages: [],
            errorCount: 0,
            warningCount: 3,
            fixableErrorCount: 0,
            fixableWarningCount: 0,
          },
          {
            filePath: 'file2.md',
            messages: [],
            suppressedMessages: [],
            errorCount: 1,
            warningCount: 0,
            fixableErrorCount: 0,
            fixableWarningCount: 0,
          },
        ];

        const warnings = ClaudeLint.getWarningResults(results);

        expect(warnings.length).toBe(1);
        expect(warnings[0].filePath).toBe('file1.md');
      });

      it('should return empty array if no warnings', () => {
        const results: LintResult[] = [
          {
            filePath: 'file1.md',
            messages: [],
            suppressedMessages: [],
            errorCount: 1,
            warningCount: 0,
            fixableErrorCount: 0,
            fixableWarningCount: 0,
          },
        ];

        const warnings = ClaudeLint.getWarningResults(results);

        expect(warnings.length).toBe(0);
      });
    });
  });

  describe('instance methods', () => {
    describe('getRulesMetaForResults', () => {
      it('should extract unique rule IDs from results', () => {
        const linter = new ClaudeLint({ cwd: tempDir });
        const results: LintResult[] = [
          {
            filePath: 'file1.md',
            messages: [
              {
                ruleId: 'claude-md-size',
                severity: 'error',
                message: 'Test error',
              },
              {
                ruleId: 'claude-md-size',
                severity: 'warning',
                message: 'Test warning',
              },
            ],
            suppressedMessages: [],
            errorCount: 1,
            warningCount: 1,
            fixableErrorCount: 0,
            fixableWarningCount: 0,
          },
        ];

        const meta = linter.getRulesMetaForResults(results);

        expect([...meta.keys()]).toEqual(['claude-md-size']);
        expect(meta.get('claude-md-size')).toMatchObject({
          ruleId: 'claude-md-size',
          category: 'CLAUDE.md',
          severity: 'warning',
          fixable: false,
          description: expect.any(String),
        });
      });

      it('should return empty map for results without rule IDs', () => {
        const linter = new ClaudeLint({ cwd: tempDir });
        const results: LintResult[] = [
          {
            filePath: 'file1.md',
            messages: [
              {
                ruleId: null,
                severity: 'error',
                message: 'Error without rule ID',
              },
            ],
            suppressedMessages: [],
            errorCount: 1,
            warningCount: 0,
            fixableErrorCount: 0,
            fixableWarningCount: 0,
          },
        ];

        const meta = linter.getRulesMetaForResults(results);

        expect(meta.size).toBe(0);
      });

      it('should handle empty results', () => {
        const linter = new ClaudeLint({ cwd: tempDir });
        const results: LintResult[] = [];

        const meta = linter.getRulesMetaForResults(results);

        expect(meta.size).toBe(0);
      });
    });

    describe('getRules', () => {
      it('should return map of registered rules', () => {
        const linter = new ClaudeLint({ cwd: tempDir });

        const rules = linter.getRules();

        expect(rules).toBeInstanceOf(Map);
        expect(rules.get('claude-md-size')).toMatchObject({
          ruleId: 'claude-md-size',
          category: 'CLAUDE.md',
        });
        for (const [ruleId, metadata] of rules) {
          expect(typeof ruleId).toBe('string');
          // Public RuleMetadata uses ruleId, not id
          expect(metadata).toHaveProperty('ruleId');
          expect(metadata).toHaveProperty('description');
          expect(metadata).toHaveProperty('category');
          expect(metadata).toHaveProperty('severity');
          expect(metadata).toHaveProperty('fixable');
          // Severity must be 'error' or 'warning' (not 'warn' or 'off')
          expect(['error', 'warning']).toContain(metadata.severity);
          // Should NOT expose internal fields
          expect(metadata).not.toHaveProperty('id');
          expect(metadata).not.toHaveProperty('name');
          expect(metadata).not.toHaveProperty('since');
          expect(metadata).not.toHaveProperty('schema');
          expect(metadata).not.toHaveProperty('defaultOptions');
        }
      });
    });
  });

  describe('configuration methods', () => {
    describe('calculateConfigForFile', () => {
      it('should return base config for file without overrides', async () => {
        const linter = new ClaudeLint({
          cwd: tempDir,
          config: {
            rules: {
              'claude-md-size': 'error' as const,
            },
          },
        });

        const config = await linter.calculateConfigForFile('test.md');

        expect(config.rules).toEqual({
          'claude-md-size': 'error',
        });
      });

      it('should apply overrides for matching files', async () => {
        const linter = new ClaudeLint({
          cwd: tempDir,
          config: {
            rules: {
              'claude-md-size': 'error' as const,
            },
            overrides: [
              {
                files: ['skills/**/*.md'],
                rules: {
                  'skill-missing-shebang': 'warn' as const,
                },
              },
            ],
          },
        });

        const config = await linter.calculateConfigForFile('skills/test/SKILL.md');

        expect(config.rules).toEqual({
          'claude-md-size': 'error',
          'skill-missing-shebang': 'warn',
        });
      });

      it('should not apply overrides for non-matching files', async () => {
        const linter = new ClaudeLint({
          cwd: tempDir,
          config: {
            rules: {
              'claude-md-size': 'error' as const,
            },
            overrides: [
              {
                files: ['skills/**/*.md'],
                rules: {
                  'skill-missing-shebang': 'warn' as const,
                },
              },
            ],
          },
        });

        const config = await linter.calculateConfigForFile('CLAUDE.md');

        expect(config.rules).toEqual({
          'claude-md-size': 'error',
        });
      });
    });

    describe('isPathIgnored', () => {
      it('should return false when no ignore patterns configured', () => {
        const linter = new ClaudeLint({ cwd: tempDir });

        expect(linter.isPathIgnored('any/file.md')).toBe(false);
      });

      it('should return true for paths matching ignore patterns', () => {
        const linter = new ClaudeLint({
          cwd: tempDir,
          config: {
            ignorePatterns: ['node_modules/**', '*.tmp'],
          },
        });

        expect(linter.isPathIgnored('node_modules/foo/bar.md')).toBe(true);
        expect(linter.isPathIgnored('test.tmp')).toBe(true);
      });

      it('should return false for paths not matching ignore patterns', () => {
        const linter = new ClaudeLint({
          cwd: tempDir,
          config: {
            ignorePatterns: ['node_modules/**', '*.tmp'],
          },
        });

        expect(linter.isPathIgnored('src/test.md')).toBe(false);
        expect(linter.isPathIgnored('CLAUDE.md')).toBe(false);
      });
    });

    describe('findConfigFile', () => {
      it('should find config file in directory', async () => {
        // Create a config file
        const configPath = join(tempDir, '.claudelintrc.json');
        writeFileSync(configPath, JSON.stringify({ rules: {} }));

        const found = await ClaudeLint.findConfigFile(tempDir);

        expect(found).toBe(configPath);
      });

      it('should return null if no config file found', async () => {
        const found = await ClaudeLint.findConfigFile(tempDir);

        expect(found).toBeNull();
      });
    });
  });

  describe('auto-fix support', () => {
    describe('multiple results for one path', () => {
      it('rejects conflicting fixes in either order before any writes', async () => {
        const name = 'skills/deploy/scripts/run.sh';
        const path = join(tempDir, name);
        const source = 'echo "example"\n';
        mkdirSync(join(tempDir, 'skills/deploy/scripts'), { recursive: true });
        writeFileSync(path, source);
        const results: LintResult[] = [];
        for (const ruleId of ['skill-missing-shebang', 'skill-shell-script-no-error-handling']) {
          const api = new ClaudeLint({
            cwd: tempDir,
            config: {
              rules: {
                'skill-missing-shebang': 'warn',
                'skill-shell-script-no-error-handling': 'warn',
              },
            },
            fix: (message) => message.ruleId === ruleId,
          });
          results.push(...(await api.lintFiles([name])));
        }
        expect(results).toHaveLength(2);
        expect(results[0].output).toBeDefined();
        expect(results[1].output).toBeDefined();
        expect(results[0].output).not.toBe(results[1].output);
        for (const pair of [results, [...results].reverse()]) {
          expect(() => ClaudeLint.getFixedContent(pair)).toThrow(/Conflicting edits.*run\.sh/);
          await expect(ClaudeLint.outputFixes(pair)).rejects.toThrow(/Conflicting edits.*run\.sh/);
          expect(readFileSync(path, 'utf8')).toBe(source);
        }
      });

      it('requires matching sources for equal outputs and ignores unchanged results', async () => {
        const filePath = join(tempDir, 'CLAUDE.md');
        const source = '# Guide\n';
        const api = new ClaudeLint({ cwd: tempDir });
        const [base] = await api.lintText(source, { filePath });
        const edit = { ...base, output: '' };
        const conflicts = [edit, { ...edit, source: 'earlier version' }];
        expect(() => ClaudeLint.getFixedContent(conflicts)).toThrow(/Conflicting edits/);
        writeFileSync(filePath, source);
        await expect(ClaudeLint.outputFixes(conflicts)).rejects.toThrow(/Conflicting edits/);
        expect(readFileSync(filePath, 'utf8')).toBe(source);
        const results = [base, edit, { ...base, output: source }, { ...edit }];
        expect(ClaudeLint.getFixedContent(results)).toEqual(new Map([[filePath, '']]));
        await ClaudeLint.outputFixes(results);
        expect(readFileSync(filePath, 'utf8')).toBe('');
      });

      it('checks path aliases before saving any files in the batch', async () => {
        const filePath = join(tempDir, 'CLAUDE.md');
        const link = join(tempDir, 'linked.md');
        const other = join(tempDir, 'other.md');
        const source = '# Original\n';
        writeFileSync(filePath, source);
        writeFileSync(other, source);
        symlinkSync(filePath, link);
        const [base] = await new ClaudeLint({ cwd: tempDir }).lintText(source, { filePath });
        const first = { ...base, output: 'one' };
        const second = { ...base, filePath: link, output: 'two' };
        for (const pair of [
          [first, second],
          [second, first],
        ]) {
          // Preview works with path strings. Writing also resolves symlinks.
          expect(ClaudeLint.getFixedContent(pair).size).toBe(2);
          await expect(
            ClaudeLint.outputFixes([{ ...first, filePath: other }, ...pair])
          ).rejects.toThrow(/Conflicting edits/);
          expect(readFileSync(filePath, 'utf8')).toBe(source);
          expect(readFileSync(other, 'utf8')).toBe(source);
        }
      });

      it('previews virtual results without a disk file and requires source to write', async () => {
        const filePath = join(tempDir, 'CLAUDE.md');
        const [base] = await new ClaudeLint({ cwd: tempDir }).lintText('Text', { filePath });
        const edit = { ...base, source: undefined, output: 'Edited' };
        expect(ClaudeLint.getFixedContent([edit, edit])).toEqual(new Map([[filePath, 'Edited']]));
        await expect(ClaudeLint.outputFixes([edit])).rejects.toThrow(/Missing original source/);
      });
    });

    describe('outputFixes', () => {
      it('previews and writes a fix that removes the entire file contents', async () => {
        const filePath = join(tempDir, 'empty.md');
        const source = 'delete everything';
        writeFileSync(filePath, source);
        const results: LintResult[] = [
          {
            filePath,
            source,
            output: '',
            messages: [],
            suppressedMessages: [],
            errorCount: 0,
            warningCount: 0,
            fixableErrorCount: 0,
            fixableWarningCount: 0,
          },
        ];
        expect(ClaudeLint.getFixedContent(results)).toEqual(new Map([[filePath, '']]));
        expect(readFileSync(filePath, 'utf8')).toBe(source);
        await ClaudeLint.outputFixes(results);
        expect(readFileSync(filePath, 'utf8')).toBe('');
      });

      it('should write fixed content to disk', async () => {
        const { readFileSync } = require('fs');
        const testFile = join(tempDir, 'test-fix.md');
        writeFileSync(testFile, '# Original content', 'utf-8');

        const results: LintResult[] = [
          {
            filePath: testFile,
            messages: [],
            suppressedMessages: [],
            errorCount: 0,
            warningCount: 0,
            fixableErrorCount: 0,
            fixableWarningCount: 0,
            source: '# Original content',
            output: '# Fixed content',
          },
        ];

        await ClaudeLint.outputFixes(results);

        const written = readFileSync(testFile, 'utf-8');
        expect(written).toBe('# Fixed content');
      });

      it('should not write if output equals source', async () => {
        const testFile = join(tempDir, 'test-nochange.md');
        writeFileSync(testFile, '# Content', 'utf-8');

        const results: LintResult[] = [
          {
            filePath: testFile,
            messages: [],
            suppressedMessages: [],
            errorCount: 0,
            warningCount: 0,
            fixableErrorCount: 0,
            fixableWarningCount: 0,
            source: '# Content',
            output: '# Content', // Same as source
          },
        ];

        await ClaudeLint.outputFixes(results);

        // File should remain unchanged
        const { readFileSync } = require('fs');
        const content = readFileSync(testFile, 'utf-8');
        expect(content).toBe('# Content');
      });

      it('should handle results without output', async () => {
        const results: LintResult[] = [
          {
            filePath: join(tempDir, 'no-output.md'),
            messages: [],
            suppressedMessages: [],
            errorCount: 0,
            warningCount: 0,
            fixableErrorCount: 0,
            fixableWarningCount: 0,
            source: '# Content',
            // No output property
          },
        ];

        // Should not throw
        await expect(ClaudeLint.outputFixes(results)).resolves.not.toThrow();
      });
    });

    describe('getFixedContent', () => {
      it('should return map of fixed content', () => {
        const results: LintResult[] = [
          {
            filePath: 'file1.md',
            messages: [],
            suppressedMessages: [],
            errorCount: 0,
            warningCount: 0,
            fixableErrorCount: 0,
            fixableWarningCount: 0,
            source: 'original',
            output: 'fixed',
          },
          {
            filePath: 'file2.md',
            messages: [],
            suppressedMessages: [],
            errorCount: 0,
            warningCount: 0,
            fixableErrorCount: 0,
            fixableWarningCount: 0,
            source: 'unchanged',
            output: 'unchanged',
          },
        ];

        const fixed = ClaudeLint.getFixedContent(results);

        expect(fixed.size).toBe(1);
        expect(fixed.get('file1.md')).toBe('fixed');
        expect(fixed.has('file2.md')).toBe(false);
      });

      it('should return empty map if no fixes', () => {
        const results: LintResult[] = [
          {
            filePath: 'file1.md',
            messages: [],
            suppressedMessages: [],
            errorCount: 0,
            warningCount: 0,
            fixableErrorCount: 0,
            fixableWarningCount: 0,
            source: 'content',
          },
        ];

        const fixed = ClaudeLint.getFixedContent(results);

        expect(fixed.size).toBe(0);
      });
    });
  });

  describe('lintText', () => {
    it('should lint text content without writing to disk', async () => {
      const linter = new ClaudeLint({ cwd: tempDir });
      const code = '# CLAUDE.md\n\nThis is test content.';

      const results = await linter.lintText(code, { filePath: 'CLAUDE.md' });

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBe(1);
      expect(results[0]).toHaveProperty('filePath');
      expect(results[0]).toHaveProperty('messages');
      expect(results[0]).toHaveProperty('errorCount');
      expect(results[0]).toHaveProperty('warningCount');
    });

    it('should accept filePath option for config resolution', async () => {
      const linter = new ClaudeLint({ cwd: tempDir });
      const code = '# Test CLAUDE.md\n\nContent here.';

      const results = await linter.lintText(code, { filePath: 'test/CLAUDE.md' });

      expect(results.length).toBe(1);
      expect(results[0].filePath).toContain('test/CLAUDE.md');
    });

    it('should work without filePath option', async () => {
      const linter = new ClaudeLint({ cwd: tempDir });
      const code = '# Test Content\n\nSome markdown text.';

      const results = await linter.lintText(code);

      expect(results.length).toBe(1);
      expect(results[0]).toHaveProperty('filePath');
      expect(results[0]).toHaveProperty('messages');
    });

    it('should validate markdown content correctly', async () => {
      const linter = new ClaudeLint({ cwd: tempDir });
      const code = '# CLAUDE.md\n\nValid content for a CLAUDE.md file.';

      const results = await linter.lintText(code, { filePath: 'CLAUDE.md' });

      expect(results[0]).toHaveProperty('errorCount');
      expect(results[0]).toHaveProperty('warningCount');
      // Results should have at least source property
      expect(results[0].source).toBe(code);
    });

    it('should handle skills content', async () => {
      const linter = new ClaudeLint({ cwd: tempDir });
      const code = '#!/bin/bash\n\n# Test skill\necho "hello"';

      const results = await linter.lintText(code, { filePath: 'skills/test/test.sh' });

      expect(results.length).toBe(1);
      expect(results[0].filePath).toContain('test.sh');
    });

    it('should return source in results', async () => {
      const linter = new ClaudeLint({ cwd: tempDir });
      const code = '# Test\n\nContent.';

      const results = await linter.lintText(code, { filePath: 'test.md' });

      expect(results[0].source).toBe(code);
    });

    it('should handle empty content', async () => {
      const linter = new ClaudeLint({ cwd: tempDir });
      const code = '';

      const results = await linter.lintText(code, { filePath: 'empty.md' });

      expect(results.length).toBe(1);
      expect(results[0].source).toBe('');
    });

    it('reports bad config entries before creating the path matcher', () => {
      const config = { ignorePatterns: [null as unknown as string] };
      expect(() => new ClaudeLint({ cwd: tempDir, config })).toThrow(
        'ignorePatterns must be an array of strings'
      );
    });

    it('uses the same path for ignored files, queries and warning messages', async () => {
      const config = { ignorePatterns: ['CLAUDE.md'] };
      const linter = new ClaudeLint({ cwd: tempDir, config });
      const source = '@missing.md\n';
      const file = join(tempDir, 'CLAUDE.md');
      writeFileSync(file, source);
      for (const filePath of ['CLAUDE.md', './CLAUDE.md', file]) {
        expect(linter.isPathIgnored(filePath)).toBe(true);
        const warned = await linter.lintText(source, { filePath, warnIgnored: true });
        expect(warned).toEqual([
          expect.objectContaining({
            filePath: file,
            errorCount: 0,
            warningCount: 1,
            source,
            messages: [
              expect.objectContaining({
                severity: 'warning',
                message: 'File ignored due to configuration',
              }),
            ],
          }),
        ]);
        expect(await linter.lintText(source, { filePath })).toEqual([]);
      }
      expect(await linter.lintFiles(['CLAUDE.md'])).toEqual([]);
      expect(linter.isPathIgnored('nested/CLAUDE.md')).toBe(true);
      const unfiltered = new ClaudeLint({ cwd: tempDir, config, ignore: false });
      expect(
        (await unfiltered.lintText(source, { filePath: file, warnIgnored: true }))[0].errorCount
      ).toBe(1);
      expect((await unfiltered.lintFiles([file]))[0].errorCount).toBe(1);
    });

    it('shares nested directory, anchored, absolute and negated ignore semantics with discovery', async () => {
      const config = {
        ignorePatterns: [
          'cache/',
          '/CLAUDE.md',
          join(tempDir, 'specific.md'),
          '**/*.log',
          '!keep.log',
        ],
      };
      const api = new ClaudeLint({ cwd: tempDir, config });
      for (const path of ['fixtures/cache/CLAUDE.md', 'CLAUDE.md', 'specific.md', 'temp.log']) {
        expect(api.isPathIgnored(path)).toBe(true);
        expect(api.isPathIgnored(join(tempDir, path))).toBe(true);
      }
      for (const path of ['keep.log', 'sub/CLAUDE.md', 'sub/specific.md'])
        expect(api.isPathIgnored(path)).toBe(false);
    });

    it('forwards ignore false to the import reader lookup', async () => {
      writeFileSync(join(tempDir, 'CLAUDE.md'), '@AGENTS.md\n');
      const config = { ignorePatterns: ['AGENTS.md'] };
      const linter = new ClaudeLint({ cwd: tempDir, config, ignore: false });
      const [result] = await linter.lintText('@missing.md\n', { filePath: 'AGENTS.md' });
      expect(result.messages.map((m) => m.ruleId)).toContain('claude-md-import-missing');
    });

    it('matches relative ignore globs from the containing configuration directory', async () => {
      const nested = join(tempDir, 'child');
      mkdirSync(nested);
      writeFileSync(
        join(tempDir, '.claudelintrc.json'),
        JSON.stringify({ ignorePatterns: ['child/*.md', '!child/keep.md'] })
      );
      const linter = new ClaudeLint({ cwd: nested });
      expect(linter.isPathIgnored('CLAUDE.md')).toBe(true);
      expect(linter.isPathIgnored(join(nested, 'CLAUDE.md'))).toBe(true);
      expect(linter.isPathIgnored('keep.md')).toBe(false);
      expect(linter.isPathIgnored('../CLAUDE.md')).toBe(false);
      const fromText = await linter.lintText('# Ignored', {
        filePath: 'CLAUDE.md',
        warnIgnored: true,
      });
      expect(fromText[0].warningCount).toBe(1);
    });
  });
});
