import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import { formatResults, lint, lintText } from '../../src/api/functions';
import { SarifFormatter } from '../../src/api/formatters/sarif';
import { setupTestDir } from '../helpers/test-utils';

/**
 * The public API must actually report problems.
 *
 * `lintText` and `lintFiles` returned ZERO messages for every input -- including
 * definitively invalid config in every category -- because they handed each validator a
 * FILE path where the validator expects a PROJECT ROOT to glob inside. Nothing ever
 * matched, so every caller was told their config was clean.
 *
 * It survived because the existing tests only assert the SHAPE of the result:
 *
 *   expect(Array.isArray(results)).toBe(true);
 *   expect(results[0].source).toBe(code);
 *
 * Every one of those passes against a function hardcoded to return a clean result. A shape
 * assertion cannot tell a working linter from a stub.
 *
 * So these tests assert BEHAVIOR: a known-bad input must produce a message naming the
 * rule or field at fault. Do not "simplify" any of them into a shape check.
 */

/** Each case is config the CLI rejects. The API must reject it too. */
const KNOWN_BAD: Array<{ what: string; filePath: string; code: string; expect: RegExp }> = [
  {
    what: 'settings with an undefined permission mode',
    filePath: '.claude/settings.json',
    code: '{"permissions":{"defaultMode":"definitely-not-a-real-mode"}}',
    expect: /defaultMode|Invalid option/i,
  },
  {
    what: 'an MCP server with a transport that does not exist',
    filePath: '.mcp.json',
    code: '{"mcpServers":{"x":{"type":"carrier-pigeon","url":"http://example.com"}}}',
    expect: /Invalid input|transport/i,
  },
  {
    what: 'a skill whose name is not kebab-case',
    filePath: '.claude/skills/demo/SKILL.md',
    code: '---\nname: NOT_KEBAB_CASE\ndescription: Formats currency values for display in reports.\n---\n\n## Usage\n\nRun it.\n',
    expect: /lowercase|kebab|name/i,
  },
  {
    what: 'a shared skill in .agents/skills whose name is not kebab-case',
    filePath: '.agents/skills/demo/SKILL.md',
    code: '---\nname: NOT_KEBAB_CASE\ndescription: Formats currency values for display in reports.\n---\n\n## Usage\n\nRun it.\n',
    expect: /lowercase|kebab|name/i,
  },
  {
    what: 'an agent whose description is too short',
    filePath: '.claude/agents/demo.md',
    code: '---\nname: demo\ndescription: Short\n---\n\nThis agent body is long enough to avoid the body-length warning entirely.\n',
    expect: /description/i,
  },
  {
    what: 'a portable Agent Plugins manifest with keywords as a string',
    filePath: 'plugin.json',
    code: '{"$schema":"https://agent-plugins.org/schemas/1.1.0/plugin.schema.json","name":"x","keywords":"not-an-array"}',
    expect: /keywords/,
  },
  {
    what: 'a Codex plugin manifest with defaultPrompt as a string',
    filePath: '.codex-plugin/plugin.json',
    code: '{"name":"x","interface":{"defaultPrompt":"Use x."}}',
    expect: /interface\.defaultPrompt/,
  },
];

describe('lintText reports real problems', () => {
  const { getTestDir } = setupTestDir();
  it('keeps a virtual finding when its path cannot be encoded', async () => {
    const results = await lintText('@missing.md', { filePath: 'docs\uD800/CLAUDE.md' });
    const report = await formatResults(results, 'sarif');
    const [issue] = JSON.parse(report).runs[0].results;
    expect(issue.ruleId).toBe('claude-md-import-missing');
    expect(issue.locations).toBeUndefined();
  });

  it.each([
    ['nested\\doc #1.md', 'file:///C:/work/repo/nested/doc%20%231.md'],
    ['//server/share/doc #1.md', 'file://server/share/doc%20%231.md'],
  ])('recognizes Windows paths in SARIF for %s', async (filePath, uri) => {
    const [result] = await lintText('@missing.md', { filePath: 'CLAUDE.md' });
    const report = await formatResults([{ ...result, filePath }], 'sarif', {
      cwd: 'C:\\work\\repo',
    });
    const [issue] = JSON.parse(report).runs[0].results;
    expect(issue.locations[0].physicalLocation.artifactLocation.uri).toBe(uri);
  });

  it('keeps the package prefix for primary and related files within the workspace', async () => {
    const root = getTestDir();
    const cwd = join(root, 'packages', 'docs');
    vi.spyOn(process, 'env', 'get').mockReturnValue({ ...process.env, GITHUB_WORKSPACE: root });
    mkdirSync(cwd, { recursive: true });
    const [result] = await lintText('@missing.md', { filePath: join(cwd, 'CLAUDE.md') });
    const message = { ...result.messages[0], importLocation: { file: 'child #1.md', line: 3 } };
    const results = [{ ...result, messages: [message] }];
    const github = await formatResults(results, 'github', { cwd });
    expect(github).toContain('file=' + join('packages', 'docs', 'CLAUDE.md') + ',');
    const sarif = await formatResults(results, 'sarif', { cwd });
    const [issue] = JSON.parse(sarif).runs[0].results;
    expect(issue.locations[0].physicalLocation.artifactLocation.uri).toBe(
      'packages/docs/CLAUDE.md'
    );
    expect(issue.relatedLocations[0].physicalLocation.artifactLocation.uri).toBe(
      'packages/docs/child%20%231.md'
    );
  });

  it('preserves the nested import location and the root line in lintText', async () => {
    const filePath = join(getTestDir(), 'CLAUDE.md');
    const file = join(getTestDir(), 'child.md');
    writeFileSync(file, '# Child\n\n@missing.md');
    const [result] = await lintText('Title\n@child.md', { filePath });
    const sarif = JSON.parse(new SarifFormatter().format([result]));
    const missing = sarif.runs[0].results.find(
      (issue: { ruleId: string }) => issue.ruleId === 'claude-md-import-missing'
    );
    expect(missing.relatedLocations[0].physicalLocation).toEqual({
      artifactLocation: { uri: 'child.md' },
      region: { startLine: 3 },
    });
    expect(result.messages).toContainEqual(
      expect.objectContaining({
        ruleId: 'claude-md-import-missing',
        line: 2,
        importLocation: { file, line: 3 },
      })
    );
  });
  beforeEach(() => {
    vi.spyOn(process, 'cwd').mockReturnValue(getTestDir());
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    {
      what: 'a portable Agent Plugins manifest at the root',
      filePath: 'plugin.json',
      code: '{"$schema":"https://agent-plugins.org/schemas/1.1.0/plugin.schema.json","name":"claudelint","keywords":["portable"]}',
    },
    {
      what: 'a Codex plugin manifest',
      filePath: '.codex-plugin/plugin.json',
      code: '{"skills":"./skills"}',
    },
  ])('leaves $what alone', async ({ filePath, code }) => {
    mkdirSync(join(getTestDir(), 'skills'));
    const results = await lintText(code, { filePath });
    expect(results.flatMap((r) => r.messages)).toEqual([]);
  });

  it.each(KNOWN_BAD)('reports on $what', async ({ filePath, code, expect: pattern }) => {
    const results = await lintText(code, { filePath });
    const messages = results.flatMap((r) => r.messages);

    expect(messages.length).toBeGreaterThan(0);
    expect(messages.map((m) => m.message).join('\n')).toMatch(pattern);
  });

  it('still reports clean for VALID config (not just "reports something always")', async () => {
    // The mirror image of the bug: a fix that reports on everything is no better than one
    // that reports on nothing. Pin both directions.
    const results = await lintText('{"permissions":{"defaultMode":"acceptEdits"}}', {
      filePath: '.claude/settings.json',
    });

    expect(results.flatMap((r) => r.messages.filter((m) => m.severity === 'error'))).toEqual([]);
  });

  it('applies the validator for the given filePath, not every validator', async () => {
    // A settings document linted AS a settings file must not be dragged through the skill
    // or agent validators -- that is what `getApplicableValidators` is for, and it used to
    // ignore its filePath argument entirely and return all of them.
    const results = await lintText('{"permissions":{"defaultMode":"acceptEdits"}}', {
      filePath: '.claude/settings.json',
    });

    const ruleIds = results.flatMap((r) => r.messages.map((m) => m.ruleId ?? ''));
    expect(ruleIds.filter((id) => id.startsWith('skill-') || id.startsWith('agent-'))).toEqual([]);
  });
});

describe('lintFiles reports real problems', () => {
  let project: string;

  beforeEach(() => {
    project = mkdtempSync(join(tmpdir(), 'claudelint-api-'));
  });

  afterEach(() => {
    rmSync(project, { recursive: true, force: true });
  });

  function write(relPath: string, content: string): string {
    const file = join(project, relPath);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content, 'utf8');
    return file;
  }

  it('reports errors for a bad settings file on disk', async () => {
    const file = write('.claude/settings.json', '{"permissions":{"defaultMode":"not-a-mode"}}');

    const results = await lint([file], { cwd: project });
    const messages = results.flatMap((r) => r.messages);

    expect(messages.length).toBeGreaterThan(0);
  });

  it('reports errors for a bad skill on disk', async () => {
    const file = write(
      '.claude/skills/demo/SKILL.md',
      '---\nname: NOT_KEBAB\ndescription: Formats currency values for display in reports.\n---\n\n## Usage\n\nx\n'
    );

    const results = await lint([file], { cwd: project });

    expect(results.flatMap((r) => r.messages).length).toBeGreaterThan(0);
  });
});

describe('lintText and lint check the hooks files a Codex plugin names', () => {
  let plugin: string;

  beforeEach(() => {
    plugin = mkdtempSync(join(tmpdir(), 'claudelint-api-codex-hooks-'));
    vi.spyOn(process, 'cwd').mockReturnValue(plugin);
    mkdirSync(join(plugin, 'hooks'));
    writeFileSync(
      join(plugin, 'plugin.json'),
      JSON.stringify({
        $schema: 'https://agent-plugins.org/schemas/1.1.0/plugin.schema.json',
        name: 'repo-policy',
        extensions: { 'com.openai': { hooks: ['./hooks/session.json'] } },
      })
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    rmSync(plugin, { recursive: true, force: true });
  });

  it('reports a bad handler in a hooks file named by the manifest', async () => {
    const code = JSON.stringify({ hooks: { SessionStart: [{ hooks: [{ type: 'http' }] }] } });
    const file = join(plugin, 'hooks', 'session.json');
    writeFileSync(file, code);

    const fromText = await lintText(code, { filePath: file });
    expect(fromText.flatMap((r) => r.messages).map((m) => m.message)).toEqual([
      'Invalid hook type for Codex: http',
    ]);
    const fromDisk = await lint([file], { cwd: plugin });
    expect(fromDisk.flatMap((r) => r.messages).map((m) => m.message)).toEqual([
      'Invalid hook type for Codex: http',
    ]);
  });
});
