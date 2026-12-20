import { mkdirSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { setupTestDir } from '../helpers/test-utils';
import { loadProjectRules, validateProject } from '../../src/cli/utils/check-project';
import { Reporter } from '../../src/utils/reporting/reporting';
import { RuleRegistry } from '../../src/utils/rules/registry';
import '../../src/validators';

describe('project checks', () => {
  const { getTestDir } = setupTestDir();
  function write(path: string, content: string) {
    const file = join(getTestDir(), path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    return file;
  }

  function check(options: Partial<Parameters<typeof validateProject>[0]> = {}) {
    return validateProject({
      config: {},
      options: {},
      hasCustomRules: false,
      projectRoot: join(getTestDir(), 'app'),
      reporter: new Reporter({ format: 'json' }),
      ...options,
    });
  }

  it('separates changed-file selections and enforces both package boundaries and root ignores', async () => {
    const root = getTestDir();
    const file = write('app/CLAUDE.md', '@missing.md\n');
    write('app/docs/CLAUDE.md', '@ignored.md\n');
    write('app/nested/CLAUDE.md', '@nested.md\n');
    write('app/.claude/commands/task.md', '# Old command\n');
    write('.claudelintignore', 'app/docs/\n');
    const workspaceIgnore = { root, nestedRoots: [join(root, 'app/nested')] };
    const scope = { workspaceIgnore, options: { cacheStrategy: 'content' as const } };
    expect(await check({ ...scope, changedFiles: [] })).toEqual([]);
    const scoped = await check({ ...scope, changedFiles: [file] });
    expect(scoped.flatMap((c) => c.result.warnings)).toHaveLength(0);
    expect(scoped.flatMap((c) => c.result.errors).map((e) => e.file)).toEqual([file]);
    const cached = await check({ ...scope, changedFiles: [file] });
    expect(cached.flatMap((c) => c.result.errors)).toEqual(scoped.flatMap((c) => c.result.errors));
    const all = await check(scope);
    expect(all.flatMap((c) => c.result.errors).map((e) => e.file)).toEqual([file]);
    expect(all.flatMap((c) => c.result.warnings).map((w) => w.ruleId)).toContain(
      'commands-deprecated-directory'
    );
    expect(existsSync(join(root, 'app/.claudelint-cache'))).toBe(true);
    const noIgnore = await check({ workspaceIgnore, options: { ignore: false } });
    expect(noIgnore.flatMap((c) => c.result.errors)).toHaveLength(2);
    const excluded = await check({
      workspaceIgnore,
      options: { ignorePattern: ['.claude/commands/'] },
    });
    expect(excluded.flatMap((c) => c.result.warnings)).toHaveLength(0);
  });

  it('resolves stdin against the package root and skips unrelated validators and caching', async () => {
    const root = getTestDir();
    write('app/exists.md', '# Present\n');
    const stdin = { stdinFilename: 'CLAUDE.md', stdinContent: '@exists.md\n' };
    const results = await check({ stdin });
    expect(results.map((r) => r.id)).toEqual(['claude-md']);
    expect(results[0].result.valid).toBe(true);
    expect(results[0].result.validatedFiles).toEqual([join(root, 'app/CLAUDE.md')]);
    expect(existsSync(join(root, 'app/.claudelint-cache'))).toBe(false);
    await expect(check({ stdin: { ...stdin, stdinFilename: 'unknown.txt' } })).rejects.toThrow(
      'No validator matches'
    );
  });

  it('keeps project rules local and does not cache results that depend on their source', async () => {
    const app = join(getTestDir(), 'app');
    write('app/CLAUDE.md', '# Project\n');
    write(
      'app/.claudelint/rules/local.js',
      'exports.rule = {meta: {id:"project-gate",name:"Gate",description:"Check the project",category:"CLAUDE.md",severity:"error",fixable:false,deprecated:false},validate(ctx){ctx.report({message:"Project issue"})}};'
    );
    expect(await loadProjectRules(app, { customRules: false })).toBe(false);
    await RuleRegistry.withLocalRules(async () => {
      const hasCustomRules = await loadProjectRules(app, {});
      expect(hasCustomRules).toBe(true);
      const results = await check({
        hasCustomRules,
        config: { rules: { 'project-gate': 'error' } },
      });
      expect(results.flatMap((c) => c.result.errors).map((e) => e.message)).toContain(
        'Project issue'
      );
      await expect(loadProjectRules(app, {})).rejects.toThrow(/project-gate.*conflicts/);
    });
    expect(RuleRegistry.exists('project-gate')).toBe(false);
    expect(existsSync(join(app, '.claudelint-cache'))).toBe(false);
  });
});
