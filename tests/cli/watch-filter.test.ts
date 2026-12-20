import { getTriggeredValidators, isWatchedFile } from '../../src/cli/commands/watch';

describe('isWatchedFile', () => {
  it.each([
    'CLAUDE.md',
    '.gitignore',
    '.claudelintignore',
    'sub/.claudelintignore',
    '.claudelint/rules/local.js',
    '.claudelint/rules/nested/local.ts',
    '.agents/skills/my-skill/scripts/task.py',
    'skills/my-skill/bin.bash',
    'skills/my-skill/scripts/check.js',
    '.claude/settings.json',
    '.claude/hooks/lint.sh',
    '.claude/approvals.yml',
    'services/billing/.claude/approvals.yaml',
    '.claude/classifiers/change_risk/def.yml',
  ])('watches %s', (file) => {
    expect(isWatchedFile(file)).toBe(true);
  });

  it.each(['pnpm-lock.yaml', '.github/workflows/ci.yml', 'src/index.ts', 'pyproject.toml'])(
    'ignores %s',
    (file) => {
      expect(isWatchedFile(file)).toBe(false);
    }
  );
});

describe('getTriggeredValidators', () => {
  it('includes readers of imported Markdown and hooks loaded from a plugin', () => {
    expect(getTriggeredValidators('.claude/rules/note.md')).toContain('claude-md');
    expect(getTriggeredValidators('references/notes.md')).toContain('skills');
    expect(getTriggeredValidators('.codex-plugin/plugin.json')).toContain('hooks');
  });

  // A classifier's prompt.md decides whether def.yml needs a prompt key
  it('revalidates approvals when a classifier prompt changes', () => {
    expect(getTriggeredValidators('.claude/classifiers/change_risk/prompt.md')).toContain(
      'approvals'
    );
  });

  it("revalidates skills when a skill's agents/openai.yaml changes", () => {
    const file = '.agents/skills/notes/agents/openai.yaml';
    expect(isWatchedFile(file)).toBe(true);
    expect(getTriggeredValidators(file)).toContain('skills');
  });

  it("revalidates MCP servers when Codex's config.toml changes", () => {
    const file = '.codex/config.toml';
    expect(isWatchedFile(file)).toBe(true);
    expect(getTriggeredValidators(file)).toContain('mcp');
  });
});
