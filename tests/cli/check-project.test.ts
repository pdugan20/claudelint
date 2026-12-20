import { mkdirSync, writeFileSync, existsSync, symlinkSync, unlinkSync } from 'fs';
import { join, dirname } from 'path';
import { setupTestDir } from '../helpers/test-utils';
import { loadProjectRules, validateProject } from '../../src/cli/utils/check-project';
import { Reporter } from '../../src/utils/reporting/reporting';
import { RuleRegistry } from '../../src/utils/rules/registry';
import { setConfigDirectory } from '../../src/utils/config/overrides';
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

  it('separates equal configurations with different override roots', async () => {
    const file = write('app/CLAUDE.md', 'A long instruction');
    const config = (dir: string) =>
      setConfigDirectory(
        {
          overrides: [
            {
              files: ['CLAUDE.md'],
              rules: { 'claude-md-size': { severity: 'error', options: { maxSize: 3 } } },
            },
          ],
        },
        dir
      );
    const app = dirname(file);
    const fromConfig = await check({ config: config(join(app, 'config')) });
    expect(fromConfig.flatMap((r) => r.result.errors)).toHaveLength(0);
    const fromRoot = await check({ config: config(app) });
    expect(fromRoot.flatMap((r) => r.result.errors).map((e) => e.ruleId)).toContain(
      'claude-md-size'
    );
  });

  it.each(['file', 'directory'])(
    'rechecks a retargeted %s symlink with byte-identical plugin inputs',
    async (kind) => {
      write(
        'app/.codex-plugin/plugin.json',
        JSON.stringify({ name: 'sample', version: '1.0.0', hooks: './selected/commands.json' })
      );
      const inside = write('app/inside/commands.json', '{"hooks":{}}');
      const outside = write('outside/commands.json', '{"hooks":{}}');
      const link = join(getTestDir(), 'app', 'selected');
      if (kind === 'file') mkdirSync(link);
      const pointer = kind === 'file' ? join(link, 'commands.json') : link;
      const target = (file: string) =>
        symlinkSync(
          kind === 'file' ? file : dirname(file),
          pointer,
          kind === 'file' ? 'file' : 'dir'
        );
      target(inside);
      const issues = async (cache: boolean) =>
        (await check({ options: { cacheStrategy: 'content', cache } }))
          .find((r) => r.id === 'plugin')!
          .result.errors.map((e) => e.message);
      expect(await issues(true)).toEqual([]);
      unlinkSync(pointer);
      target(outside);
      const cached = await issues(true);
      const fresh = await issues(false);
      expect(fresh).toContain('hooks resolves outside the plugin root: ./selected/commands.json');
      expect(cached).toEqual(fresh);
    }
  );

  it('checks symlink depth if a file becomes a symlink to identical content', async () => {
    write('app/CLAUDE.md', '@guide.md');
    const file = write('app/guide.md', '# Guide');
    write('app/actual.md', '# Guide');
    const issues = async () =>
      (
        await check({
          options: { cacheStrategy: 'content' },
          config: {
            rules: {
              'claude-md-rules-circular-symlink': {
                severity: 'error',
                options: { maxSymlinkDepth: 1 },
              },
            },
          },
        })
      )
        .flatMap((r) => r.result.errors)
        .map((e) => e.message);
    expect(await issues()).toEqual([]);
    unlinkSync(file);
    symlinkSync('actual.md', join(dirname(file), 'middle.md'));
    symlinkSync('middle.md', file);
    expect(await issues()).toContain('Symlink depth exceeds 1: guide.md');
  });

  it('reloads the hook readers when the plugin overlay appears and disappears', async () => {
    write(
      'app/hooks/hooks.json',
      JSON.stringify({
        hooks: { Notification: [{ hooks: [{ type: 'command', command: 'echo hi' }] }] },
      })
    );
    const events = async () => {
      const hooks = (await check()).find((r) => r.id === 'hooks')!.result;
      return [...hooks.errors, ...hooks.warnings].map((e) => e.ruleId);
    };
    expect(await events()).not.toContain('hooks-invalid-event');
    const manifest = write(
      'app/.codex-plugin/plugin.json',
      JSON.stringify({ name: 'test', version: '1.0.0' })
    );
    expect(await events()).toContain('hooks-invalid-event');
    unlinkSync(manifest);
    expect(await events()).not.toContain('hooks-invalid-event');
  });

  it.each(['.gitignore', '.claudelintignore'])(
    'respects edits to %s even when the same skill is discovered',
    async (ignoreFile) => {
      write(
        'app/skills/notes/SKILL.md',
        '---\nname: notes\ndescription: Print notes\n---\n# Notes'
      );
      const script = 'skills/notes/scripts/start.sh';
      write('app/' + script, 'echo hello');
      write('app/' + ignoreFile, script + '\n');
      const problems = async () => {
        const result = (
          await check({ config: { rules: { 'skill-shell-script-no-error-handling': 'error' } } })
        ).find((r) => r.id === 'skills')!.result;
        return result.errors.map((e) => e.ruleId);
      };
      expect(await problems()).not.toContain('skill-shell-script-no-error-handling');
      write('app/' + ignoreFile, '');
      expect(await problems()).toContain('skill-shell-script-no-error-handling');
    }
  );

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
