import { spawnSync } from 'child_process';
import { join } from 'path';
import { writeFileSync, readFileSync, utimesSync } from 'fs';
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
