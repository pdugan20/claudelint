import { spawnSync } from 'child_process';
import { symlinkSync, chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { setupTestDir } from '../helpers/test-utils';

describe('CLI file writes', () => {
  const { getTestDir } = setupTestDir();
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [join(__dirname, '../../bin/claudelint'), ...args], {
      cwd: getTestDir(),
      encoding: 'utf8',
      timeout: 10000,
    });

  const content = (name: string) =>
    '---\nname: ' +
    name +
    '\ndescription: Deploys the application\n---\n\nSee `references/guide.md`.\n';

  function skill(name: string) {
    const dir = join(getTestDir(), 'skills', name);
    mkdirSync(join(dir, 'references'), { recursive: true });
    writeFileSync(join(dir, 'references/guide.md'), 'Guide\n');
    const file = join(dir, 'SKILL.md');
    writeFileSync(file, content(name));
    return file;
  }

  it('respects each source of exclusions before fixing and allows --no-ignore', () => {
    const names = ['by-git', 'by-lint', 'by-config', 'by-cli', 'by-other', 'included'];
    const files = names.map(skill);
    writeFileSync(join(getTestDir(), '.gitignore'), 'skills/by-git/\n');
    writeFileSync(join(getTestDir(), '.claudelintignore'), 'skills/by-lint/\n');
    writeFileSync(
      join(getTestDir(), '.claudelintrc.json'),
      JSON.stringify({
        extends: 'claudelint:recommended',
        ignorePatterns: ['skills/by-config/**'],
      })
    );
    const args = [
      'check-all',
      '--fix',
      '--ignore-pattern',
      'skills/by-cli/**',
      '--ignore-pattern',
      'skills/by-other/**',
    ];
    const first = run(...args);
    expect(first.status).toBe(0);
    expect(readFileSync(files[5], 'utf8')).toContain('](./references/guide.md)');
    expect(files.slice(0, 5).map((file) => readFileSync(file, 'utf8'))).toEqual(
      names.slice(0, 5).map(content)
    );
    expect(run(...args, '--no-ignore').status).toBe(0);
    for (const file of files)
      expect(readFileSync(file, 'utf8')).toContain('](./references/guide.md)');
  });

  it('cannot fix an ignored skill through a symlink', () => {
    const file = skill('shared');
    mkdirSync(join(getTestDir(), '.claude/skills'), { recursive: true });
    symlinkSync(
      join(getTestDir(), 'skills/shared'),
      join(getTestDir(), '.claude/skills/shared'),
      'dir'
    );
    writeFileSync(join(getTestDir(), '.claudelintignore'), '/skills/shared/\n');
    expect(run('check-all', '--fix').status).toBe(0);
    expect(readFileSync(file, 'utf8')).toBe(content('shared'));
  });

  it('reevaluates cached script results after editing ignore files', () => {
    skill('cached');
    writeFileSync(join(getTestDir(), 'skills/cached/run.sh'), 'echo hello\n');
    writeFileSync(
      join(getTestDir(), '.claudelintrc.json'),
      '{"rules":{"skill-missing-shebang":"error"}}'
    );
    const ignore = join(getTestDir(), '.gitignore');
    writeFileSync(ignore, '*.sh\n');
    expect(run('check-all', '--format', 'json').stdout).not.toContain('skill-missing-shebang');
    writeFileSync(ignore, '# run all checks\n');
    expect(run('check-all', '--format', 'json').stdout).toContain('skill-missing-shebang');
  });

  it.each(['.gitignore', '.claudelintignore'])(
    'refreshes the commands warning when %s is edited in place',
    (name) => {
      mkdirSync(join(getTestDir(), '.claude/commands'), { recursive: true });
      const ignore = join(getTestDir(), name);
      writeFileSync(ignore, '# include commands\n');
      const check = () => {
        const result = run('check-all', '--format', 'json');
        expect(result.status).toBe(0);
        return result.stdout;
      };
      expect(check()).toContain('commands-deprecated-directory');
      writeFileSync(ignore, '.claude/commands/\n');
      expect(check()).not.toContain('commands-deprecated-directory');
      writeFileSync(ignore, '# include commands again\n');
      expect(check()).toContain('commands-deprecated-directory');
    }
  );

  it('rejects invalid JSON in format check mode', () => {
    mkdirSync(join(getTestDir(), '.claude'));
    writeFileSync(join(getTestDir(), '.claude/settings.json'), '{');
    const result = run('format', '--check');
    expect(result.status).toBe(1);
    expect(result.stdout + result.stderr).toContain('settings.json');
  });

  it('passes discovered paths literally to formatters', () => {
    const file = skill('a[1]');
    const excluded = skill('a1');
    writeFileSync(file, '#     Visible\n');
    writeFileSync(excluded, '#     Excluded\n');
    writeFileSync(join(getTestDir(), '.claudelintrc.json'), '{"ignorePatterns":["skills/a1/"]}');
    run('format', '--fix');
    expect(readFileSync(excluded, 'utf8')).toBe('#     Excluded\n');
    expect(readFileSync(file, 'utf8')).toBe('# Visible\n');
  });

  it('fails when Markdownlint cannot save a fix and Prettier has no changes', () => {
    const file = join(getTestDir(), 'CLAUDE.md');
    writeFileSync(file, '# Heading!\n', { mode: 0o444 });
    try {
      const result = run('format', '--fix');
      expect(result.status).toBe(1);
      expect(result.stdout + result.stderr).toContain('CLAUDE.md');
    } finally {
      chmodSync(file, 0o644);
    }
  });

  it('leaves ignored sibling scripts alone', () => {
    skill('deploy-app');
    const script = join(getTestDir(), 'skills/deploy-app/run.sh');
    writeFileSync(script, 'echo hello\n');
    writeFileSync(join(getTestDir(), '.claudelintrc.json'), '{"extends":"claudelint:all"}');
    const result = run('check-all', '--fix', '--ignore-pattern', '**/*.sh');
    expect([0, 1]).toContain(result.status);
    expect(readFileSync(script, 'utf8')).toBe('echo hello\n');
  });

  it('exits unsuccessfully if a warning-only fix cannot be saved', () => {
    const file = skill('deploy-app');
    chmodSync(file, 0o444);
    try {
      const result = run('check-all', '--fix');
      expect(result.stdout + result.stderr).toContain('1 fixes failed');
      expect(result.status).toBe(1);
      expect(readFileSync(file, 'utf8')).toBe(content('deploy-app'));
    } finally {
      chmodSync(file, 0o644);
    }
  });

  it('reports a read-only package and leaves the project unmodified', () => {
    const file = join(getTestDir(), 'package.json');
    writeFileSync(file, '{}', { mode: 0o444 });
    try {
      const result = run('init', '--yes', '--hooks', '--preset', 'strict');
      expect(existsSync(join(getTestDir(), '.claude'))).toBe(false);
      expect(result.status).not.toBe(0);
      expect(result.stdout + result.stderr).toMatch(/package.json/);
      expect(result.stdout + result.stderr).not.toContain('created successfully');
      expect(existsSync(join(getTestDir(), '.claudelintrc.json'))).toBe(false);
      expect(readFileSync(file, 'utf8')).toBe('{}');
    } finally {
      chmodSync(file, 0o644);
    }
  });
});
