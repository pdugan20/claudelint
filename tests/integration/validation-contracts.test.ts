import { spawnSync } from 'child_process';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { setupTestDir } from '../helpers/test-utils';

describe('CLI validation contracts', () => {
  const { getTestDir } = setupTestDir();
  const run = (...args: string[]) => {
    const result = spawnSync(process.execPath, [join(__dirname, '../../bin/claudelint'), ...args], {
      cwd: getTestDir(),
      encoding: 'utf8',
      timeout: 10000,
    });
    if (result.error) throw result.error;
    return { status: result.status, output: result.stdout + result.stderr, stdout: result.stdout };
  };
  function write(file: string, content: string) {
    const path = join(getTestDir(), file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  const config = (value: unknown) => write('.claudelintrc.json', JSON.stringify(value));
  const size = { severity: 'warn', options: { maxSize: 10 } };

  it.each([
    { rules: { 'claude-md-size': 'erorr' } },
    { overrides: [{ files: ['*.md'], rules: { 'claude-md-size': { severity: 'bad' } } }] },
    { overrides: [{ files: ['*.md'], rules: { 'unknown-rule': 'off' } }] },
    { rules: { 'claude-md-size': { severity: 'warn', options: { maxSize: -1 } } } },
    { targets: [] },
    { output: { format: 'jsn' } },
    { maxWarnings: '1' },
  ])('rejects %j in both config validation and runtime', (value) => {
    config(value);
    for (const cmd of ['validate-config', 'check-all']) expect(run(cmd).status).toBe(2);
  });

  it('does not count an object with severity off as enabled', () => {
    config({ rules: { 'claude-md-size': { severity: 'off' } } });
    expect(run('validate-config').output).toContain('0 rules enabled');
  });

  it('applies CLI severity last and retains base and matching rule options', () => {
    write('CLAUDE.md', '# Development instructions\n');
    const check = (severity: string) =>
      run('check-all', '--no-cache', '--rule', 'claude-md-size:' + severity);
    config({ rules: { 'claude-md-size': size } });
    expect(check('error').status).toBe(1);
    config({ overrides: [{ files: ['CLAUDE.md'], rules: { 'claude-md-size': size } }] });
    expect(check('error').status).toBe(1);
    expect(check('off').output).not.toContain('claude-md-size');
  });

  it('keeps project rule loading opt-in during configuration inspection', () => {
    write('CLAUDE.md', '# Documentation\n');
    write(
      '.claudelint/rules/fixture.js',
      "console.error('loaded project rule'); exports.rule = { meta: { id: 'fixture', name: 'Fixture', description: 'Test rule', category: 'Skills', severity: 'warn', fixable: false }, validate() {} };"
    );
    for (const args of [['validate-config'], ['resolve-config', 'CLAUDE.md']]) {
      config({ rules: { 'claude-md-size': 'warn' } });
      const inspection = run(...args);
      expect(inspection.status).toBe(0);
      expect(inspection.output).not.toContain('loaded project rule');
      config({ rules: { fixture: 'warn' } });
      const requested = run(...args, '--custom-rules');
      expect(requested.status).toBe(0);
      expect(requested.output).toContain('loaded project rule');
    }
  });

  it.each([
    ['validate-config', '--custom-rules'],
    ['resolve-config', 'CLAUDE.md', '--custom-rules'],
    ['validate-claude-md'],
    ['check-all', '--no-cache'],
  ])('reports a broken local rule for %s even without a matching config entry', (...args) => {
    write('CLAUDE.md', '# Documentation\n');
    config({ rules: { 'claude-md-size': 'warn' } });
    write(
      '.claudelint/rules/broken.js',
      "exports.rule = { meta: { id: 'broken', name: 'Broken', description: 'Invalid severity', category: 'Skills', severity: 'warning', fixable: false }, validate() {} };"
    );
    const result = run(...args);
    expect(result.status).toBe(2);
    expect(result.output).toContain('broken.js');
    expect(result.output).toContain("Invalid severity 'warning'");
  });

  it('resolves a file outside the configured project against its own defaults', () => {
    write('other/CLAUDE.md', '# Documentation\n');
    write('app/.claudelintrc.json', '{"rules":{"claude-md-size":"off"}}');
    const result = spawnSync(
      process.execPath,
      [join(__dirname, '../../bin/claudelint'), 'resolve-config', '../other/CLAUDE.md'],
      {
        cwd: join(getTestDir(), 'app'),
        encoding: 'utf8',
      }
    );
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout).rules['claude-md-size']).toBe('warn');
  });

  it('shows the active recommended preset without a config file', () => {
    write('CLAUDE.md', '# Quick start\n');
    const data = JSON.parse(run('resolve-config', 'CLAUDE.md', '--format', 'json').stdout);
    expect(data.rules['claude-md-size']).toBe('warn');
    expect(data.rules['skill-missing-version']).toBe('off');
  });

  it.each([
    ['check-all', '--rule', 'skiill-name:error'],
    ['check-all', '--preset', 'strictt'],
    ['init', '--yes', '--preset', 'strictt'],
    ['check-all', '--format', 'jsn'],
    ['check-all', '--fix-type', 'every'],
    ['check-all', '--cache-strategy', 'other'],
    ['check-all', '--max-warnings', 'abc'],
    ['check-all', '--max-warnings', '1warn'],
    ['validate-skills', '--max-warnings', '1.5'],
    ['validate-skills', '--max-warnings', '-2'],
  ])('reports invalid arguments %s %s %s before side effects', (...args) => {
    const result = run(...args);
    expect(result.status).toBe(2);
    expect(result.output).toContain(args[args.length - 1].split(':')[0]);
    expect(existsSync(join(getTestDir(), '.claudelintrc.json'))).toBe(false);
  });

  it('reports malformed Codex TOML for hooks alone and once in check-all', () => {
    const path = '.codex/config.toml';
    write(path, '[[hooks.Stop');
    expect(run('validate-hooks', '--path', path).status).toBe(1);
    expect(run('validate-hooks').status).toBe(1);
    const all = run('check-all', '--format', 'json');
    expect(all.status).toBe(1);
    expect(JSON.parse(all.stdout).errorCount).toBe(1);
  });

  it('fails for a missing --skill', () => {
    const result = run('validate-skills', '--skill', 'unknown');
    expect(result.status).toBe(1);
    expect(result.output).toContain('unknown');
    expect(result.output).not.toContain('All checks passed');
    config({ output: { format: 'json' } });
    const json = run('validate-skills', '--skill', 'unknown');
    expect(JSON.parse(json.stdout)).toMatchObject({ valid: false, errorCount: 1 });
  });

  it('enforces warnings-as-errors even below the configured warning limit', () => {
    write(
      'skills/deploy/SKILL.md',
      '---\nname: deploy\ndescription: Deploys a service\n---\n\nSee `references/guide.md`.\n'
    );
    write('skills/deploy/references/guide.md', '# Guide\n');
    const args = ['validate-skills', '--max-warnings', '100'];
    expect(run('validate-skills').status).toBe(1);
    expect(run('validate-skills', '--max-warnings', '-1').status).toBe(0);
    expect(run(...args).status).toBe(0);
    expect(run('validate-skills', '--max-warnings', '0').status).toBe(1);
    expect(run(...args, '--warnings-as-errors').status).toBe(1);
  });

  it('rejects an empty skill name even when other skills exist', () => {
    write('skills/deploy/SKILL.md', '# Deploy\n');
    const result = run('validate-skills', '--skill', '', '--max-warnings', '10');
    expect(result.status).toBe(1);
    expect(result.output).toMatch(/No Skills files found/);
  });

  it('reports an unreadable Markdownlint configuration', () => {
    write('CLAUDE.md', '# Guide\n');
    write('.markdownlint.json', '{');
    const result = run('format', '--check');
    expect(result.status).toBe(1);
    expect(result.output).toContain('.markdownlint.json');
  });

  it.each(['{', '{"rules":[]}'])(
    'fails a malformed migration regardless of output format (%s)',
    (content) => {
      write('.claudelintrc.json', content);
      const text = run('migrate');
      expect(text.status).toBe(2);
      expect(text.output).not.toContain('No deprecated rules');
      expect(JSON.parse(run('migrate', '--format', 'json').stdout).success).toBe(false);
    }
  );
});
