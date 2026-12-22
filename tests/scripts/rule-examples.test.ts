import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ClaudeLint } from '../../src';
import type { RuleId } from '../../src/rules/rule-ids';
import { RuleRegistry } from '../../src/utils/rules/registry';
import { setupTestDir } from '../helpers/test-utils';

// Only complete inputs can be passed to lintText. Directory diagrams, excerpts
// and examples that need sibling manifests belong in the per-rule fixture tests.
const files = {
  'agent-tools': '.claude/agents/test.md',
  'agent-disallowed-tools': '.claude/agents/test.md',
  'agent-hooks': '.claude/agents/test.md',
  'output-style-name': '.claude/output-styles/test.md',
  'output-style-description': '.claude/output-styles/test.md',
  'plugin-description-required': '.claude-plugin/plugin.json',
  'claude-md-content-too-many-sections': 'CLAUDE.md',
  'hooks-invalid-config': '.claude/settings.json',
  'hooks-missing-script': '.claude/settings.json',
} satisfies Partial<Record<RuleId, string>>;
const skills: RuleId[] = [
  'skill-side-effects-without-disable-model',
  'skill-agent',
  'skill-allowed-tools',
  'skill-name',
  'skill-version',
  'skill-body-long-code-block',
  'skill-body-too-long',
  'skill-body-word-count',
  'skill-description-max-length',
  'skill-description-missing-trigger',
  'skill-overly-generic-name',
];
const limits: Partial<Record<RuleId, Record<string, number>>> = {
  'skill-description-max-length': { maxLength: 40 },
  'skill-body-word-count': { maxWords: 8 },
  'skill-body-too-long': { maxLines: 4 },
  'skill-body-long-code-block': { maxLines: 2 },
  'claude-md-content-too-many-sections': { maxSections: 3 },
};

describe('published rule examples', () => {
  const { getTestDir } = setupTestDir();
  const paths = new Map<RuleId, string>(Object.entries(files) as [RuleId, string][]);
  for (const id of skills) paths.set(id, '.claude/skills/test/SKILL.md');
  for (const [id, path] of paths) {
    const examples = RuleRegistry.get(id)!.docs!.examples;
    for (const kind of ['incorrect', 'correct'] as const) {
      for (const sample of examples[kind]) {
        it(`${id} (${kind}) — ${sample.description}`, async () => {
          const cwd = getTestDir();
          if (id === 'hooks-missing-script') {
            await mkdir(join(cwd, 'scripts'));
            await writeFile(join(cwd, 'scripts/lint.sh'), '');
          }
          const filePath = sample.description.includes('.codex/hooks.json')
            ? '.codex/hooks.json'
            : path;
          const api = new ClaudeLint({
            cwd,
            config: { rules: { [id]: { severity: 'error', options: limits[id] } } },
          });
          const [result] = await api.lintText(sample.code, { filePath });
          expect(result.messages.some((issue) => issue.ruleId === id)).toBe(kind === 'incorrect');
        });
      }
    }
  }
});
