/**
 * Integration tests for workspace CLI flags
 */

import { spawnSync } from 'child_process';
import { readFileSync, mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

describe('Workspace CLI Integration', () => {
  let tempDir: string;
  const projectRoot = join(__dirname, '../..');
  const claudelintBin = join(projectRoot, 'bin/claudelint');

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'claudelint-cli-test-'));
  });

  afterEach(() => {
    rmSync(tempDir, { recursive: true, force: true });
  });

  /**
   * Helper to execute CLI command.
   * Returns combined stdout+stderr as 'stdout' for backwards compatibility,
   * plus separate streams for targeted assertions.
   */
  function runCLI(args: string, expectError = false, cwd = tempDir) {
    const argList = args.split(' ');
    const result = spawnSync(claudelintBin, argList, {
      cwd,
      encoding: 'utf-8',
    });

    if (result.error) throw result.error;
    if (result.status === null) throw new Error(`CLI exited on ${result.signal}`);
    const code = result.status;

    if (!expectError && code !== 0) {
      throw new Error(
        `CLI exited with code ${code}.\nstdout: ${result.stdout}\nstderr: ${result.stderr}`
      );
    }

    // Combine stdout+stderr for backwards-compatible assertions
    return {
      stdout: result.stdout + result.stderr,
      raw: result.stdout,
      stderr: result.stderr || '',
      code,
    };
  }

  it('requires a root-relative path when workspace directory names collide', () => {
    writeFileSync(
      join(tempDir, 'package.json'),
      JSON.stringify({ workspaces: ['apps/*', 'libs/*'] })
    );
    for (const group of ['apps', 'libs']) {
      const dir = join(tempDir, group, 'docs');
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: group + '-docs' }));
      writeFileSync(join(dir, 'CLAUDE.md'), group === 'apps' ? '# Clean\n' : '@missing.md\n');
    }
    const ambiguous = runCLI('check-all --workspace docs', true);
    expect(ambiguous.code).toBe(2);
    expect(ambiguous.stderr).toMatch(/ambiguous/i);
    expect(ambiguous.stderr).toContain('apps/docs');
    expect(ambiguous.stderr).toContain('libs/docs');
    expect(runCLI('check-all --workspace apps/docs').code).toBe(0);
    const exact = runCLI('check-all --workspace libs/docs', true, join(tempDir, 'apps/docs'));
    expect(exact.code).toBe(1);
    expect(exact.stdout).toContain('claude-md-import-missing');
  });

  /**
   * Create a pnpm workspace fixture
   */
  function createPnpmWorkspace() {
    // Root workspace config
    writeFileSync(join(tempDir, 'pnpm-workspace.yaml'), 'packages:\n  - "packages/*"\n');

    // Root config
    writeFileSync(
      join(tempDir, '.claudelintrc.json'),
      JSON.stringify({
        rules: {
          'claude-md-size': 'error',
        },
      })
    );

    // Create packages
    mkdirSync(join(tempDir, 'packages'));

    // Package 1 (valid)
    mkdirSync(join(tempDir, 'packages', 'app-1'));
    writeFileSync(
      join(tempDir, 'packages', 'app-1', '.claudelintrc.json'),
      JSON.stringify({
        extends: '../../.claudelintrc.json',
      })
    );

    // Package 2 (valid)
    mkdirSync(join(tempDir, 'packages', 'app-2'));
    writeFileSync(
      join(tempDir, 'packages', 'app-2', '.claudelintrc.json'),
      JSON.stringify({
        extends: '../../.claudelintrc.json',
      })
    );

    // Package 3 (valid)
    mkdirSync(join(tempDir, 'packages', 'shared'));
    writeFileSync(
      join(tempDir, 'packages', 'shared', '.claudelintrc.json'),
      JSON.stringify({
        extends: '../../.claudelintrc.json',
      })
    );
  }

  /**
   * Create workspace with validation errors
   */
  function createWorkspaceWithErrors() {
    createPnpmWorkspace();

    // Add CLAUDE.md to app-1 that's too large (will error)
    const largeContent = 'a'.repeat(100000); // 100KB (over 50KB limit)
    writeFileSync(join(tempDir, 'packages', 'app-1', 'CLAUDE.md'), largeContent);

    // Add valid CLAUDE.md to app-2
    writeFileSync(join(tempDir, 'packages', 'app-2', 'CLAUDE.md'), '# Test\n\nValid content.');
  }

  it('reads shared settings and imported Markdown once for all packages', () => {
    createPnpmWorkspace();
    writeFileSync(join(tempDir, 'base-config.json'), JSON.stringify({ maxWarnings: 5 }));
    writeFileSync(join(tempDir, 'shared.md'), '# Shared');
    for (const name of ['app-1', 'app-2', 'shared']) {
      const dir = join(tempDir, 'packages', name);
      writeFileSync(
        join(dir, '.claudelintrc.json'),
        JSON.stringify({ extends: '../../base-config.json' })
      );
      writeFileSync(join(dir, 'CLAUDE.md'), '@../../shared.md');
    }
    // Count actual file reads in the compiled CLI without changing the results.
    const counter = join(tempDir, 'count-reads.cjs');
    writeFileSync(
      counter,
      `
      const {basename}=require('node:path');
      for(const [api,method] of [[require('node:fs'),'readFileSync'],[require('node:fs/promises'),'readFile']]){
        const read=api[method];
        api[method]=function(file,...args){
          if (typeof file==='string' && ['base-config.json','shared.md'].includes(basename(file))) {
            console.error('Read: '+basename(file));
          }
          return read.call(this,file,...args);
        }
      }
    `
    );
    const child = spawnSync(
      process.execPath,
      [
        '--require',
        counter,
        claudelintBin,
        'check-all',
        '--workspaces',
        '--no-cache',
        '--format',
        'json',
      ],
      { cwd: tempDir, encoding: 'utf8', env: { ...process.env, NO_UPDATE_NOTIFIER: '1' } }
    );
    if (child.error) throw child.error;
    expect(child.status).toBe(0);
    expect(child.stderr.match(/Read: base-config\.json/g)).toHaveLength(1);
    expect(child.stderr.match(/Read: shared\.md/g)).toHaveLength(1);
  });

  describe('--workspace flag', () => {
    it('validates specific package by name', () => {
      createPnpmWorkspace();

      const result = runCLI('check-all --workspace app-1');

      expect(result.code).toBe(0);
      expect(result.stdout).toContain('app-1');
    });

    it('errors when package not found', () => {
      createPnpmWorkspace();

      const result = runCLI('check-all --workspace nonexistent', true);

      expect(result.code).toBe(2);
      const output = result.stdout + result.stderr;
      expect(output).toContain('Available packages:');
      expect(output).toContain('app-1');
      expect(output).toContain('app-2');
      expect(output).toContain('shared');
    });

    it('displays available packages on error', () => {
      createPnpmWorkspace();

      const result = runCLI('check-all --workspace missing-pkg', true);

      expect(result.code).toBe(2);
      expect(result.stdout).toContain('Available packages:');
      // Should list all 3 packages
      const lines = result.stdout.split('\n');
      const packageLines = lines.filter(
        (l) => l.includes('app-1') || l.includes('app-2') || l.includes('shared')
      );
      expect(packageLines.length).toBeGreaterThanOrEqual(3);
    });

    it('errors when no workspace detected', () => {
      // No workspace config in tempDir

      const result = runCLI('check-all --workspace app-1', true);

      expect(result.code).toBe(2);
      // Error message goes to logger which may be formatted/colored
      // Just verify the command exits with error code 2
    });

    it('validates package in its directory context', () => {
      createWorkspaceWithErrors();

      // Validate app-1 (has error)
      const result = runCLI('check-all --workspace app-1', true);

      expect(result.code).toBe(1); // Should fail due to size error
      expect(result.stdout).toContain('app-1');
      expect(result.stdout).toContain('claude-md-size');
    });
  });

  describe('--workspaces flag', () => {
    it('validates all packages', () => {
      createPnpmWorkspace();

      const result = runCLI('check-all --workspaces');

      expect(result.code).toBe(0);
      expect(result.stdout).toContain('Validating 3 workspace packages');
      expect(result.stdout).toContain('app-1');
      expect(result.stdout).toContain('app-2');
      expect(result.stdout).toContain('shared');
    });

    it('aggregates errors across packages', () => {
      createWorkspaceWithErrors();

      const result = runCLI('check-all --workspaces', true);

      expect(result.code).toBe(1); // Should fail due to app-1 error
      expect(result.stdout).toContain('Workspace Summary');
      expect(result.stdout).toContain('Total packages: 3');
      expect(result.stdout).toContain('Failed packages: 1');
    });

    it('shows workspace summary', () => {
      createPnpmWorkspace();

      const result = runCLI('check-all --workspaces');

      expect(result.stdout).toContain('Workspace Summary');
      expect(result.stdout).toContain('Total packages:');
      expect(result.stdout).toContain('Failed packages:');
      expect(result.stdout).toContain('Total errors:');
      expect(result.stdout).toContain('Total warnings:');
    });

    it('exit code is 1 when any package fails', () => {
      createWorkspaceWithErrors();

      const result = runCLI('check-all --workspaces', true);

      expect(result.code).toBe(1);
      expect(result.stdout).toContain('Failed packages: 1');
    });

    it('exit code is 0 when all packages pass', () => {
      createPnpmWorkspace();

      const result = runCLI('check-all --workspaces');

      expect(result.code).toBe(0);
      expect(result.stdout).toContain('Failed packages: 0');
    });

    it('displays failed packages list', () => {
      createWorkspaceWithErrors();

      const result = runCLI('check-all --workspaces', true);

      expect(result.stdout).toContain('Failed packages:');
      expect(result.stdout).toContain('app-1'); // Only app-1 should fail
    });

    it('errors when no workspace detected', () => {
      // No workspace config

      const result = runCLI('check-all --workspaces', true);

      expect(result.code).toBe(2);
      // Error message goes to logger which may be formatted/colored
      // Just verify the command exits with error code 2
    });
  });

  describe('package configuration and scope', () => {
    const pkg = (name: string, file: string) => join(tempDir, 'packages', name, file);
    const setConfig = (name: string, config: object) =>
      writeFileSync(pkg(name, '.claudelintrc.json'), JSON.stringify(config));

    it.each(['--workspace app-1', '--workspaces'])(
      'applies the selected package config with %s',
      (selection) => {
        createWorkspaceWithErrors();
        setConfig('app-1', {
          extends: '../../.claudelintrc.json',
          rules: { 'claude-md-size': 'off' },
        });
        const result = runCLI('check-all ' + selection);
        expect(result.code).toBe(0);
        expect(result.stdout).not.toContain('claude-md-size');
      }
    );

    it.each([
      ['json', '', 'json'],
      ['sarif', '', 'sarif'],
      ['sarif', ' --format json', 'json'],
    ])('keeps %s reports on package config errors%s', (format, flag, expected) => {
      createPnpmWorkspace();
      writeFileSync(join(tempDir, '.claudelintrc.json'), JSON.stringify({ output: { format } }));
      const report = join(tempDir, 'report.txt');
      for (const [config, reason] of [
        ['{', 'Error loading config file'],
        [JSON.stringify({ rules: { 'unknown-package-rule': 'error' } }), 'unknown-package-rule'],
      ]) {
        writeFileSync(pkg('app-2', '.claudelintrc.json'), config);
        writeFileSync(report, 'OLD');
        const run = runCLI('check-all --workspaces -o report.txt' + flag, true);
        expect(run.code).toBe(2);
        const saved = JSON.parse(readFileSync(report, 'utf8'));
        if (expected === 'json') {
          expect(saved).toMatchObject({ valid: false, errorCount: 1 });
          expect(saved.validators[0].errors[0].message).toContain(reason);
        } else {
          expect(saved.version).toBe('2.1.0');
          expect(saved.runs[0].results[0].message.text).toContain(reason);
        }
      }
    });

    it('returns one JSON document, counts warnings across packages and honors each gate', () => {
      createPnpmWorkspace();
      for (const name of ['app-1', 'app-2']) {
        setConfig(name, {
          rules: { 'claude-md-size': { severity: 'warn', options: { maxSize: 3 } } },
        });
        writeFileSync(pkg(name, 'CLAUDE.md'), '# Project\n');
      }
      const check = (flag: string) => runCLI('check-all --workspaces --format json ' + flag, true);
      const report = check('--max-warnings 2');
      expect(report.code).toBe(0);
      expect(JSON.parse(report.raw)).toMatchObject({ errorCount: 0, warningCount: 2 });
      for (const gate of ['--strict', '--warnings-as-errors', '--max-warnings 1']) {
        const failed = check(gate);
        expect(failed.code).toBe(1);
        expect(JSON.parse(failed.raw)).toMatchObject({ errorCount: 0, warningCount: 2 });
      }
    });

    it.each(['--workspaces', '--workspace app-1'])(
      'honors workspace-root exclusions before writing with %s',
      (selection) => {
        createPnpmWorkspace();
        const root = (skill: string) => 'packages/app-1/skills/' + skill + '/';
        const names = ['by-git', 'by-lint', 'by-config', 'by-cli', 'included'];
        const paths = names.map((name) => {
          mkdirSync(join(tempDir, root(name)), { recursive: true });
          const path = join(tempDir, root(name), 'SKILL.md');
          writeFileSync(
            path,
            '---\nname: wrong\ndescription: Deploys to the app preview environment\n---\n\n# Deploy\n'
          );
          return path;
        });
        writeFileSync(join(tempDir, '.gitignore'), root('by-git') + '\n');
        writeFileSync(join(tempDir, '.claudelintignore'), root('by-lint') + '\n');
        writeFileSync(
          join(tempDir, '.claudelintrc.json'),
          JSON.stringify({ ignorePatterns: [root('by-config')] })
        );
        const args = 'check-all ' + selection + ' --fix --ignore-pattern ' + root('by-cli');
        runCLI(args, true);
        expect(readFileSync(paths[4], 'utf8')).toContain('name: included');
        for (const path of paths.slice(0, 4))
          expect(readFileSync(path, 'utf8')).toContain('name: wrong');
        runCLI(args + ' --no-ignore', true);
        for (const [i, path] of paths.entries())
          expect(readFileSync(path, 'utf8')).toContain('name: ' + names[i]);
      }
    );

    it('applies workspace fixes in the correct package and leaves previews unchanged', () => {
      createPnpmWorkspace();
      const path = pkg('app-1', 'skills/deploy');
      mkdirSync(path, { recursive: true });
      const file = join(path, 'SKILL.md');
      const original =
        '---\nname: other\ndescription: Deploys a project to preview\n---\n\n# Deploy\n';
      writeFileSync(file, original);
      setConfig('app-1', { rules: { 'skill-name-directory-mismatch': 'warn' } });
      const preview = runCLI('check-all --workspaces --fix-dry-run', true);
      expect(preview.stdout).toContain('name: deploy');
      expect(readFileSync(file, 'utf8')).toBe(original);
      runCLI('check-all --workspaces --fix', true);
      expect(readFileSync(file, 'utf8')).toBe(original.replace('name: other', 'name: deploy'));
    });

    it('keeps each package’s rule modules local to that package', () => {
      createPnpmWorkspace();
      for (const name of ['app-1', 'app-2']) {
        setConfig(name, { rules: { 'local-check': 'error' } });
        mkdirSync(pkg(name, '.claudelint/rules'), { recursive: true });
        writeFileSync(pkg(name, 'CLAUDE.md'), '# Instructions\n');
        writeFileSync(
          pkg(name, '.claudelint/rules/check.js'),
          `exports.rule = {
            meta: { id:'local-check', name:'Local check', description:'Checks package content', category:'CLAUDE.md', severity:'error',fixable:false,deprecated:false },
            validate(ctx) {ctx.report({message: 'Loaded from ${name}'})}
          };`
        );
      }
      writeFileSync(pkg('shared', 'CLAUDE.md'), '# Instructions\n');
      const result = runCLI('check-all --workspaces --format json', true);
      expect(result.code).toBe(1);
      const data = JSON.parse(result.raw);
      expect(data.errorCount).toBe(2);
      for (const name of ['app-1', 'app-2']) {
        expect(result.raw).toContain('Loaded from ' + name);
      }
    });

    function createSinglePackageWithRule() {
      createPnpmWorkspace();
      writeFileSync(join(tempDir, 'pnpm-workspace.yaml'), 'packages:\n  - "packages/app-1"\n');
      setConfig('app-1', { rules: { 'package-rule': 'error' } });
      writeFileSync(pkg('app-1', 'CLAUDE.md'), '# App\n');
      const putRule = (root: string, body: string) => {
        mkdirSync(join(root, '.claudelint/rules'), { recursive: true });
        writeFileSync(
          join(root, '.claudelint/rules/status.js'),
          `exports.rule = {
          meta: {id:'package-rule',name:'Check',description:'Check a package',category:'CLAUDE.md',severity:'error',fixable:false,deprecated:false},
          validate(ctx){${body}}
        };`
        );
      };
      putRule(pkg('app-1', ''), "ctx.report({message:'Package finding'})");
      return putRule;
    }

    it('validates an explicit config after loading the package rules', () => {
      createSinglePackageWithRule();
      const result = runCLI(
        'check-all --workspaces --config packages/app-1/.claudelintrc.json',
        true
      );
      expect(result.code).toBe(1);
      expect(result.stdout).toContain('Package finding');
    });

    it.each(['--workspaces', '--workspace app-1'])(
      'rejects conflicting custom rule ids in %s',
      (selection) => {
        const putRule = createSinglePackageWithRule();
        putRule(tempDir, '');
        const result = runCLI('check-all ' + selection, true);
        expect(result.code).toBe(2);
        expect(result.stdout).toMatch(/package-rule.*conflicts/);
      }
    );

    it('does not reuse reports after an edit to a package rule', () => {
      createPnpmWorkspace();
      setConfig('app-1', { rules: { 'custom-status': 'error' } });
      mkdirSync(pkg('app-1', '.claudelint/rules'), { recursive: true });
      writeFileSync(pkg('app-1', 'CLAUDE.md'), '# Instructions\n');
      const rule = (body: string) =>
        writeFileSync(
          pkg('app-1', '.claudelint/rules/status.js'),
          `exports.rule = {
        meta: {id:'custom-status', name:'Status',description:'Check package status',category:'CLAUDE.md',severity:'error',fixable:false,deprecated:false},
        validate(ctx) { ${body} }
      };`
        );
      rule('');
      expect(runCLI('check-all --workspaces').code).toBe(0);
      rule("ctx.report({message:'New finding'})");
      const changed = runCLI('check-all --workspaces', true);
      expect(changed.code).toBe(1);
      expect(changed.stdout).toContain('New finding');
    });

    it.each(['--workspace app-1', '--workspaces'])(
      'gives nested packages exclusive ownership with %s',
      (selection) => {
        createPnpmWorkspace();
        writeFileSync(
          join(tempDir, 'pnpm-workspace.yaml'),
          'packages:\n  - "packages/*"\n  - "packages/app-1/tools"\n'
        );
        mkdirSync(pkg('app-1', 'tools'));
        setConfig('app-1/tools', { rules: { 'claude-md-size': 'off' } });
        writeFileSync(pkg('app-1', 'tools/CLAUDE.md'), 'x'.repeat(100000));
        writeFileSync(pkg('app-1', 'CLAUDE.md'), '# App\n');
        const result = runCLI('check-all ' + selection + ' --no-ignore', true);
        expect(result.code).toBe(0);
        expect(result.stdout).toContain(
          selection === '--workspaces'
            ? 'Checked 2 files across 1 category'
            : 'Checked 1 file across 1 category'
        );
        setConfig('app-1/tools', { rules: { 'claude-md-size': 'error' } });
        const own = runCLI('check-all ' + selection + ' --format json', true);
        expect(JSON.parse(own.raw).errorCount).toBe(selection === '--workspaces' ? 1 : 0);
      }
    );

    it('uses the package root for imports from stdin', () => {
      createPnpmWorkspace();
      writeFileSync(join(tempDir, 'CHANGELOG.md'), '# Changes\n');
      const check = () =>
        spawnSync(
          claudelintBin,
          [
            'check-all',
            '--workspace',
            'app-1',
            '--stdin',
            '--stdin-filename',
            'CLAUDE.md',
            '--format',
            'json',
          ],
          { cwd: tempDir, input: '@./CHANGELOG.md\n', encoding: 'utf8' }
        );
      const missing = check();
      expect(missing.status).toBe(1);
      expect(missing.stdout).toContain('claude-md-import-missing');
      writeFileSync(pkg('app-1', 'CHANGELOG.md'), '# Local changes\n');
      expect(check().status).toBe(0);
    });

    it('checks references relative to each package, independent of the order of validation', () => {
      createPnpmWorkspace();
      for (const name of ['app-1', 'app-2']) {
        mkdirSync(pkg(name, 'src'));
        mkdirSync(pkg(name, 'docs'));
        writeFileSync(pkg(name, 'src/' + name + '.ts'), '');
        writeFileSync(pkg(name, 'docs/CLAUDE.md'), 'See `src/' + name + '.ts`.\n');
        setConfig(name, { rules: { 'claude-md-file-reference-invalid': 'error' } });
      }
      expect(runCLI('check-all --workspaces').code).toBe(0);
      rmSync(pkg('app-2', 'src/app-2.ts'));
      const failed = runCLI('check-all --workspaces', true);
      expect(failed.code).toBe(1);
      expect(failed.stdout).toContain('src/app-2.ts');
      expect(failed.stdout).not.toContain('src/app-1.ts');
    });
  });

  describe('npm workspaces', () => {
    it('detects npm workspaces from package.json', () => {
      // Create npm workspace
      writeFileSync(
        join(tempDir, 'package.json'),
        JSON.stringify({
          name: 'monorepo',
          workspaces: ['packages/*'],
        })
      );

      mkdirSync(join(tempDir, 'packages'));
      mkdirSync(join(tempDir, 'packages', 'lib-1'));
      writeFileSync(join(tempDir, 'packages', 'lib-1', '.claudelintrc.json'), '{}');

      const result = runCLI('check-all --workspaces');

      expect(result.code).toBe(0);
      expect(result.stdout).toContain('Validating 1 workspace packages');
      expect(result.stdout).toContain('lib-1');
    });
  });

  describe('workspace root auto-detection', () => {
    it('checks the selected package from a sibling directory', () => {
      createWorkspaceWithErrors();
      const nested = join(tempDir, 'packages', 'app-2');
      const result = runCLI('check-all --workspace app-1', true, nested);
      expect(result.code).toBe(1);
      expect(result.stdout).toContain('app-1');
      expect(result.stdout).toContain('claude-md-size');
    });

    it.each(['packages/app-2', 'packages/app-1/src/components'])(
      'checks all packages from %s',
      (relative) => {
        createPnpmWorkspace();
        for (const name of ['app-1', 'app-2', 'shared'])
          writeFileSync(join(tempDir, 'packages', name, 'CLAUDE.md'), '# Clean\n');
        const cwd = join(tempDir, relative);
        mkdirSync(cwd, { recursive: true });
        const result = runCLI('check-all --workspaces', false, cwd);
        expect(result.code).toBe(0);
        expect(result.stdout).toContain('Validating 3 workspace packages');
        for (const name of ['app-1', 'app-2', 'shared']) expect(result.stdout).toContain(name);
        expect(result.stdout).toContain('Failed packages: 0');
        expect(result.stdout).toContain('Checked 3 files across 1 category (claude-md)');
      }
    );

    it('shows error when run from non-workspace directory', () => {
      // No workspace config
      const result = runCLI('check-all --workspaces', true);

      expect(result.code).toBe(2);
      const output = result.stdout + result.stderr;
      expect(output).toContain('No workspace detected');
    });
  });

  describe('edge cases', () => {
    it('handles empty workspace (no packages)', () => {
      writeFileSync(join(tempDir, 'pnpm-workspace.yaml'), 'packages:\n  - "packages/*"\n');

      // Create packages dir but no packages
      mkdirSync(join(tempDir, 'packages'));

      const result = runCLI('check-all --workspaces');

      expect(result.stdout).toContain('Validating 0 workspace packages');
    });

    it('handles package with no config', () => {
      writeFileSync(join(tempDir, 'pnpm-workspace.yaml'), 'packages:\n  - "packages/*"\n');

      mkdirSync(join(tempDir, 'packages'));
      mkdirSync(join(tempDir, 'packages', 'app-1'));
      // No .claudelintrc.json in app-1

      const result = runCLI('check-all --workspaces');

      // Should still validate (uses defaults)
      expect(result.code).toBe(0);
      expect(result.stdout).toContain('app-1');
    });
  });
});
