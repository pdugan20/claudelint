import { spawnSync } from 'child_process';
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { delimiter, dirname, join } from 'path';
import { setupTestDir } from '../helpers/test-utils';

describe('file totals and ShellCheck reporting', () => {
  const { getTestDir } = setupTestDir();
  function write(file: string, content: string) {
    const path = join(getTestDir(), file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
    return path;
  }
  function run(args: string[], input?: string) {
    const cwd = getTestDir();
    const { error, status, stdout, stderr } = spawnSync(
      process.execPath,
      [join(__dirname, '../../bin/claudelint'), ...args],
      {
        cwd,
        input,
        encoding: 'utf8',
        timeout: 15000,
        env: { ...process.env, PATH: [cwd, process.env.PATH].join(delimiter) },
      }
    );
    if (error) throw error;
    return { status, output: stdout + stderr };
  }

  it('counts one Markdown document once across both formatters', () => {
    const original = '# Example\n\n*   item   \n';
    const file = write('CLAUDE.md', original);
    for (const mode of ['--check', '--fix-dry-run']) {
      const result = run(['format', mode]);
      expect(result.status).toBe(1);
      expect(result.output).toContain('1 file checked, 0 formatted, 1 with errors');
      expect(readFileSync(file, 'utf8')).toBe(original);
    }
    const fixed = run(['format', '--fix']);
    expect(fixed.status).toBe(0);
    expect(fixed.output).toContain('1 file checked, 1 formatted, 0 with errors');
    expect(readFileSync(file, 'utf8')).toBe('# Example\n\n- item\n');
    expect(run(['format', '--check']).output).toContain(
      '1 file checked, 0 formatted, 0 with errors'
    );
  });

  it('counts a shared TOML file once on disk, from cache and on stdin', () => {
    const file = '.codex/config.toml';
    const toml = '[[hooks.Stop]]\n[[hooks.Stop.hooks]]\ntype = "command"\ncommand = "echo OK"\n';
    write(file, toml);
    for (const args of [
      ['--no-cache'],
      ['--cache'],
      ['--cache'],
      ['--stdin', '--stdin-filename', file],
    ]) {
      const result = run(['check-all', ...args], toml);
      expect(result.status).toBe(0);
      expect(result.output).toContain('Checked 1 file across 2 categories');
    }
  });

  // Make the tests deterministic on CI runners with and without a system ShellCheck.
  function scripts(body: string) {
    const bad = write('skills/demo/scripts/bad.sh', '#!/bin/sh\necho $1\n');
    write('skills/demo/scripts/good script.sh', '#!/bin/sh\necho "$1"\n');
    const stub = write('shellcheck', '#!/usr/bin/env node\n' + body);
    chmodSync(stub, 0o755);
    return bad;
  }

  it('attributes two diagnostics to just the offending script', () => {
    const bad = scripts(
      "const file = process.argv.find(arg=>arg.endsWith('/bad.sh'));" +
        "console.log(JSON.stringify([1,2].map(line=>({file,line,column:6,code:2086,message:'Double quote'}))));process.exitCode=1;"
    );
    const result = run(['format', '--check']);
    expect(result.status).toBe(1);
    expect(result.output).toContain('2 files checked, 0 formatted, 1 with errors');
    expect(result.output).toContain(bad + ':1:6');
    expect(result.output).toContain('SC2086');
    expect(result.output).not.toContain('good script.sh');
  });

  it('counts scripts without editing them in fix mode', () => {
    const script = scripts("console.log('[]');");
    const before = readFileSync(script, 'utf8');
    const result = run(['format', '--fix']);
    expect(result.status).toBe(0);
    expect(result.output).toContain('2 files checked, 0 formatted, 0 with errors');
    expect(readFileSync(script, 'utf8')).toBe(before);
  });

  it.each([
    ["console.error('cannot read options');process.exitCode=2;", 'cannot read options'],
    ["console.log('[{}]');process.exitCode=1;", 'ShellCheck returned an invalid diagnostic'],
    ["console.log('bad json');process.exitCode=1;", 'ShellCheck'],
    ["console.log('[]');process.exitCode=1;", 'ShellCheck'],
  ])('reports a ShellCheck tool failure separately for %s', (body, expected) => {
    scripts(body);
    const result = run(['format', '--check']);
    expect(result.status).toBe(2);
    expect(result.output).toContain(expected);
    expect(result.output).not.toContain('Files with formatting errors');
    expect(result.output).not.toContain('All formatting checks passed');
  });
});
