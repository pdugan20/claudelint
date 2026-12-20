import { spawnSync } from 'child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import { ClaudeLint, getFileInfo } from '../../src';

describe('single-file validation', () => {
  let root: string;

  beforeEach(() => {
    root = realpathSync(mkdtempSync(join(tmpdir(), 'claudelint-routing-')));
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  function write(name: string, content: string) {
    const file = join(root, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    return file;
  }

  function cli(filename?: string, input?: string) {
    const args = [
      join(__dirname, '../../bin/claudelint'),
      'check-all',
      '--no-cache',
      '--format',
      'json',
    ];
    if (filename) args.push('--stdin', '--stdin-filename', filename);
    const result = spawnSync(process.execPath, args, {
      cwd: root,
      input,
      encoding: 'utf8',
      timeout: 12000,
    });
    if (result.error) throw result.error;
    if (result.status !== 0 && result.status !== 1) throw new Error(result.stderr);
    return { code: result.status, ...JSON.parse(result.stdout) };
  }

  const skill =
    '---\nname: deploy\ndescription: Deploy a release when asked to publish the web app.\n---\n\n# Deploy\n\n## Usage\n\nRun the build.\n';

  it.each([
    ['.lsp.json', '{', 'LSP', 'Invalid JSON syntax'],
    ['config/events.json', '{', 'Hooks', 'Invalid JSON syntax'],
    ['skills/deploy/agents/openai.yaml', 'interface: [bad', 'Skills', 'Invalid YAML'],
  ])(
    'routes %s the same way on disk, over stdin and in the API',
    async (path, content, name, issue) => {
      write('skills/deploy/SKILL.md', skill);
      write(
        'plugin.json',
        JSON.stringify({
          $schema: 'https://agent-plugins.org/schemas/1.1.0/plugin.schema.json',
          name: 'repo-policy',
          extensions: { 'com.openai': { hooks: ['./config/events.json'] } },
        })
      );
      const file = write(path, content);
      const expected = expect.objectContaining({ message: expect.stringContaining(issue) });
      const validator = expect.objectContaining({
        name: name + ' Validator',
        errors: expect.arrayContaining([expected]),
      });
      expect(cli().validators).toContainEqual(validator);
      const api = new ClaudeLint({ cwd: root });
      expect((await api.lintFiles([path]))[0].messages).toContainEqual(expected);
      expect((await api.lintText(content, { filePath: './' + path }))[0].messages).toContainEqual(
        expected
      );

      write(path, '{}');
      for (const filename of ['./' + path, file]) {
        const piped = cli(filename, content);
        expect(piped.code).toBe(1);
        expect(piped.validators).toEqual([validator]);
        const info = await getFileInfo(filename, { cwd: root });
        expect(info.validators).toEqual([name + 'Validator']);
      }
    }
  );

  it.each(['./skills/deploy//SKILL.md', '.claude/skills/deploy//SKILL.md'])(
    'uses unsaved text for %s',
    async (filename) => {
      const file = write(filename, skill);
      const draft = skill.replace('name: deploy', 'name: other');
      for (const path of [filename, file]) {
        const result = cli(path, draft);
        expect(result.code).toBe(1);
        expect(result.validators[0].errors).toContainEqual(
          expect.objectContaining({ ruleId: 'skill-name-directory-mismatch', file })
        );
        const [api] = await new ClaudeLint({ cwd: root }).lintText(draft, { filePath: path });
        expect(api.messages.some((m) => m.ruleId === 'skill-name-directory-mismatch')).toBe(true);
        expect(api.source).toBe(draft);
      }
    }
  );

  it('applies the same instruction readers before and after saving AGENTS.md', async () => {
    write('.claudelintrc.json', JSON.stringify({ targets: ['claude-code', 'codex'] }));
    write('CLAUDE.md', '# Project\n');
    const content = '@./missing.md\n';
    const api = new ClaudeLint({ cwd: root });
    const fromText = async () =>
      (await api.lintText(content, { filePath: 'AGENTS.md' }))[0].messages.map((m) => m.ruleId);
    expect(await fromText()).not.toContain('claude-md-import-missing');
    expect(cli('AGENTS.md', content).errorCount).toBe(0);
    write('AGENTS.md', content);
    expect(cli().errorCount).toBe(0);
    expect((await api.lintFiles(['AGENTS.md']))[0].errorCount).toBe(0);

    write('CLAUDE.md', '@./AGENTS.md\n');
    expect(await fromText()).toContain('claude-md-import-missing');
    expect(cli('AGENTS.md', content).errorCount).toBe(1);
    expect(cli().errorCount).toBe(1);
  });

  it.each<[string[], string]>([
    [['claude-code'], 'AGENTS.md'],
    [['codex'], 'CLAUDE.md'],
    [['claude-code', 'codex'], 'AGENTS.md'],
  ])('skips general rules when %j cannot read %s', async (targets, filename) => {
    write(
      '.claudelintrc.json',
      JSON.stringify({ targets, rules: { 'claude-md-file-reference-invalid': 'error' } })
    );
    write('CLAUDE.md', '# Root\n');
    write('AGENTS.override.md', '# Override\n');
    const content = 'See `src/does-not-exist.ts`.\n';
    const api = new ClaudeLint({ cwd: root });
    expect((await api.lintText(content, { filePath: filename }))[0].messages).toEqual([]);
    expect(cli(filename, content).errorCount).toBe(0);
    write(filename, content);
    expect(cli().errorCount).toBe(0);
  });

  it('applies Codex checks to virtual CLAUDE.md when AGENTS.md links to it', async () => {
    write('.claudelintrc.json', JSON.stringify({ targets: ['claude-code', 'codex'] }));
    write('CLAUDE.md', '# Original\n');
    symlinkSync('CLAUDE.md', join(root, 'AGENTS.md'));
    const draft = 'x'.repeat(34000);
    const [report] = await new ClaudeLint({ cwd: root }).lintText(draft, { filePath: 'CLAUDE.md' });
    expect(report.messages.map((m) => m.ruleId)).toContain('claude-md-codex-size');
    expect(cli('CLAUDE.md', draft).warningCount).toBe(1);
  });

  it('recognizes an explicit Claude Code import of an unsaved AGENTS.override.md', async () => {
    write('CLAUDE.md', '@./AGENTS.override.md\n');
    const filename = 'AGENTS.override.md';
    const content = '@./missing.md\n';
    const api = new ClaudeLint({ cwd: root });
    const [result] = await api.lintText(content, { filePath: filename });
    expect(result.messages.map((m) => m.ruleId)).toContain('claude-md-import-missing');
    expect(cli(filename, content).errorCount).toBe(1);
    write(filename, content);
    expect(cli().errorCount).toBe(1);
  });

  it('limits LSP discovery to the selected project root', async () => {
    const file = write('fixture/.lsp.json', '{');
    const info = await getFileInfo(file, { cwd: root });
    expect(info.validators).toEqual([]);
    expect((await new ClaudeLint({ cwd: root }).lintFiles([file]))[0].errorCount).toBe(0);
    expect(cli().errorCount).toBe(0);
    expect((await getFileInfo(file, { cwd: dirname(file) })).validators).toEqual(['LSPValidator']);
  });

  it('uses the unsaved override in preference to the AGENTS.md on disk', async () => {
    write('.claudelintrc.json', JSON.stringify({ targets: ['codex'] }));
    write('AGENTS.md', 'Instructions\n');
    const content = 'x'.repeat(34000);
    const path = 'AGENTS.override.md';
    const [result] = await new ClaudeLint({ cwd: root }).lintText(content, { filePath: path });
    expect(result.messages.map((m) => m.ruleId)).toContain('claude-md-codex-size');
    expect(cli(path, content).warningCount).toBe(1);
    write(path, 'Override\n');
    expect(cli('AGENTS.md', content).warningCount).toBe(0);
  });
});
