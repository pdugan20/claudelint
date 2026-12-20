import { spawnSync } from 'child_process';
import { join } from 'path';
import { mkdirSync, realpathSync, writeFileSync, readFileSync, utimesSync } from 'fs';
import { setupTestDir } from '../helpers/test-utils';

const bin = join(__dirname, '../../bin/claudelint');

// The Git fixture in integration/changed-file-scoping exercises --changed and --since.
describe('CLI flags', () => {
  const { getTestDir } = setupTestDir();
  function run(...args: string[]) {
    const result = spawnSync(process.execPath, [bin, 'check-all', ...args], {
      cwd: getTestDir(),
      encoding: 'utf8',
      timeout: 10000,
    });
    if (result.error) throw result.error;
    return result;
  }
  function write(file: string, content: string) {
    const path = join(getTestDir(), file);
    writeFileSync(path, content);
    return path;
  }

  it.each([
    ['missing', false],
    ['CLAUDE.md', true],
  ] as const)('replaces a stale report when --cwd %s fails', (target, absolute) => {
    write('CLAUDE.md', '# Project\n');
    const report = write('result.json', '{"valid":true}');
    const result = run(
      '--cwd',
      target,
      '--output-file',
      absolute ? report : 'result.json',
      '--format',
      'json'
    );
    expect(result.status).toBe(2);
    const saved = JSON.parse(readFileSync(report, 'utf8'));
    expect(saved.valid).toBe(false);
    expect(saved.validators[0].errors[0].message).toContain(target);
  });

  it('uses configured verbosity for discovery and timing while keeping JSON parseable', () => {
    write('CLAUDE.md', '# Guide\n');
    write('.claudelintrc.json', JSON.stringify({ output: { verbose: true } }));
    const configured = run('--no-cache');
    expect(configured.status).toBe(0);
    for (const text of ['Using config file:', 'CLAUDE.md', 'Skipped (', 'Timing:']) {
      expect(configured.stderr).toContain(text);
    }
    const machine = run('--format', 'json');
    expect(JSON.parse(machine.stdout).valid).toBe(true);
    expect(machine.stdout).not.toContain('Timing:');
  });

  it.each(['--fast', '--stats'])('rejects the unsupported %s option', (flag) => {
    write('CLAUDE.md', '# Project');
    const result = run(flag);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("unknown option '" + flag + "'");
  });

  it.each(['json', 'sarif', 'github'])(
    'applies --quiet to %s stdout and saved output while enforcing the warning limit',
    (format) => {
      write('CLAUDE.md', '@missing.md');
      const result = run(
        '--rule',
        'claude-md-import-missing:warn',
        '--quiet',
        '--max-warnings',
        '0',
        '--format',
        format,
        '--output-file',
        'report.txt'
      );
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('Warning limit exceeded: 1 > 0');
      expect(result.stdout).not.toContain('claude-md-import-missing');
      expect(readFileSync(join(getTestDir(), 'report.txt'), 'utf8')).toEqual(result.stdout);
      if (format === 'github') expect(result.stdout).toBe('');
      if (format === 'json')
        expect(JSON.parse(result.stdout)).toMatchObject({ warningCount: 1, errorCount: 0 });
      if (format === 'sarif') expect(JSON.parse(result.stdout).runs[0].results).toEqual([]);
    }
  );

  it.each(['github', 'sarif'])('anchors %s output to the workspace with --cwd', (format) => {
    const cwd = realpathSync(getTestDir());
    const dir = join('packages', 'docs');
    mkdirSync(join(cwd, dir), { recursive: true });
    write(join(dir, 'CLAUDE.md'), '@missing.md');
    const result = spawnSync(
      process.execPath,
      [bin, 'check-all', '--cwd', dir, '--format', format],
      {
        cwd,
        env: { ...process.env, GITHUB_WORKSPACE: cwd },
        encoding: 'utf8',
        timeout: 10000,
      }
    );
    expect(result.status).toBe(1);
    if (format === 'github') {
      expect(result.stdout).toContain('file=' + join(dir, 'CLAUDE.md') + ',');
    } else {
      const [issue] = JSON.parse(result.stdout).runs[0].results;
      expect(issue.locations[0].physicalLocation.artifactLocation.uri).toBe(
        'packages/docs/CLAUDE.md'
      );
    }
  });

  it('skips an invalid config with --no-config', () => {
    write('CLAUDE.md', '# Project');
    write('.claudelintrc.json', '{"rules":{"unknown-rule":"error"}}');
    expect(run().status).toBe(2);
    expect(run('--no-config').status).toBe(0);
  });

  it('writes the reported issue to --output-file on a nonzero exit', () => {
    write('CLAUDE.md', '@missing.md');
    expect(run('--output-file', 'report.json', '--format', 'json').status).toBe(1);
    const output = readFileSync(join(getTestDir(), 'report.json'), 'utf8');
    expect(JSON.parse(output)).toMatchObject({ valid: false, errorCount: 1 });
    expect(output).toContain('claude-md-import-missing');
  });

  it('applies --rule, --ignore-pattern and --no-ignore to the same document', () => {
    write('CLAUDE.md', '@missing.md');
    expect(run().status).toBe(1);
    expect(run('--rule', 'claude-md-import-missing:off').status).toBe(0);
    expect(run('--ignore-pattern', 'CLAUDE.md', '--allow-empty-input').status).toBe(0);
    write('.claudelintignore', 'CLAUDE.md');
    expect(run('--allow-empty-input').status).toBe(0);
    expect(run('--no-ignore').status).toBe(1);
  }, 15000);

  it('selects the content cache and detects an edit with the original timestamp', () => {
    const path = write('CLAUDE.md', 'No problems');
    const check = () => run('--cache-strategy', 'content');
    const stamp = () => {
      const date = new Date('2024-01-01T00:00:00Z');
      utimesSync(path, date, date);
    };
    const entry = () =>
      JSON.parse(readFileSync(join(getTestDir(), '.claudelint-cache', 'index.json'), 'utf8'))
        .entries['CLAUDE.md Validator'] as { timestamp: number };
    stamp();
    expect(check().status).toBe(0);
    const before = entry();
    const now = new Date();
    utimesSync(path, now, now);
    expect(check().status).toBe(0);
    expect(entry().timestamp).toBe(before.timestamp);
    write('CLAUDE.md', '@missing.md');
    stamp();
    expect(check().status).toBe(1);
    expect(run('--cache-strategy', 'unknown').status).toBe(2);
  }, 15000);
});
