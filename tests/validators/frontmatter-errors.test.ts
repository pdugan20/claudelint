import { mkdirSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { ClaudeLint } from '../../src/api/claudelint';
import { AgentsValidator } from '../../src/validators/agents';
import { ClaudeMdValidator } from '../../src/validators/claude-md';
import { SkillsValidator } from '../../src/validators/skills';
import { OutputStylesValidator } from '../../src/validators/output-styles';
import { setupTestDir } from '../helpers/test-utils';

describe('frontmatter validation', () => {
  const { getTestDir } = setupTestDir();
  const agent = '.claude/agents/analyst.md';
  const skill = 'skills/analyst/SKILL.md';
  const style = '.claude/output-styles/analyst.md';
  const rule = '.claude/rules/analyst.md';
  const valid = { name: 'analyst', description: 'Reviews project files and explains the results.' };
  const content = (data: Record<string, unknown>) =>
    '---\n' +
    JSON.stringify(data) +
    '\n---\n\n## Guidelines\n\nReview each file and give a detailed summary.\n';
  const lint = async (path: string, input: string) => {
    const [result] = await new ClaudeLint({ cwd: getTestDir(), config: {} }).lintText(input, {
      filePath: path,
    });
    return result.messages;
  };

  it.each([
    [agent, 'agent', ['name', 'description', 'model', 'tools', 'skills', 'hooks']],
    [
      skill,
      'skill',
      ['name', 'description', 'model', 'version', 'context', 'allowed-tools', 'tags'],
    ],
    [style, 'output-style', ['name', 'description']],
    [rule, 'claude-md', ['paths']],
  ] as const)('keeps each schema error for explicit null in %s', async (file, prefix, keys) => {
    for (const key of keys) {
      const messages = await lint(file, content({ ...valid, [key]: null }));
      expect(messages.map((item) => item.ruleId)).toContain(prefix + '-' + key);
    }
  });

  it('retains missing agent requirements and accepts absent optional fields', async () => {
    for (const input of [content({}), '# Agent\n']) {
      const messages = await lint(agent, input);
      expect(messages.map((item) => item.ruleId)).toEqual(
        expect.arrayContaining(['agent-name', 'agent-description'])
      );
    }
    expect((await lint(skill, '# Title\n')).map((item) => item.ruleId)).not.toContain('skill-name');
    mkdirSync(dirname(join(getTestDir(), rule)), { recursive: true });
    writeFileSync(join(getTestDir(), rule), '# Unconditional rule\n');
    expect(
      (await lint(rule, '# Unconditional rule\n')).filter((item) => item.severity === 'error')
    ).toEqual([]);
  });

  it('reports malformed YAML even when the closing delimiter ends the file', async () => {
    const messages = await lint(skill, '---\nname: [broken\n---');
    expect(messages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ severity: 'error', message: expect.stringMatching(/YAML/) }),
      ])
    );
  });

  it('keeps a single rule diagnostic with the field location and honors disabled rules', async () => {
    const invalid = '---\nname: Bad_Name\ndescription: Reviews project files\n---\n# Test\n';
    const messages = await lint(agent, invalid);
    expect(messages.filter((item) => item.ruleId === 'agent-name')).toMatchObject([{ line: 2 }]);
    const api = new ClaudeLint({ cwd: getTestDir(), config: { rules: { 'agent-name': 'off' } } });
    const [result] = await api.lintText(content({ ...valid, name: null }), { filePath: agent });
    expect(result.messages.map((item) => item.ruleId)).not.toContain('agent-name');
  });

  it.each([
    [agent, AgentsValidator, 'agent-name'],
    [skill, SkillsValidator, 'skill-name'],
    [style, OutputStylesValidator, 'output-style-name'],
    [rule, ClaudeMdValidator, 'claude-md-paths'],
  ] as const)(
    'attributes malformed YAML to %s and checks its sibling',
    async (file, Validator, ruleId) => {
      const bad = join(getTestDir(), file.replace('analyst', 'aaa'));
      const other = join(getTestDir(), file);
      for (const path of [bad, other]) mkdirSync(dirname(path), { recursive: true });
      writeFileSync(bad, '---\nname: [broken\n---\n');
      writeFileSync(other, content({ ...valid, [file === rule ? 'paths' : 'name']: null }));
      const cwd = jest.spyOn(process, 'cwd').mockReturnValue(getTestDir());
      const validator = new Validator({ config: {} });
      cwd.mockRestore();
      const result = await validator.validate();
      expect(result.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ file: bad, message: expect.stringMatching(/YAML/) }),
        ])
      );
      expect([...result.errors, ...result.warnings]).toEqual(
        expect.arrayContaining([expect.objectContaining({ file: other, ruleId })])
      );
    }
  );
});
