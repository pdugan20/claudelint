/**
 * Rule: skill-frontmatter-unknown-keys
 *
 * Warns when SKILL.md frontmatter contains keys none of the project's target agents read.
 * Catches typos, and Claude Code-only fields in skills written for Codex.
 *
 * Accepted keys are layered: the Agent Skills specification's fields for every target,
 * Claude Code's own fields when Claude Code is a target, and claudelint's version and tags.
 */

import { Rule, RuleContext } from '../../types/rule';
import { extractFrontmatter } from '../../utils/formats/markdown';
import {
  AGENT_SKILLS_FIELDS,
  CLAUDE_CODE_SKILL_FIELDS,
  CLAUDELINT_SKILL_FIELDS,
} from '../../schemas/skill-frontmatter.schema';

const SHARED_KEYS = new Set<string>([...AGENT_SKILLS_FIELDS, ...CLAUDELINT_SKILL_FIELDS]);
const CLAUDE_CODE_KEYS = new Set<string>(CLAUDE_CODE_SKILL_FIELDS);

export const rule: Rule = {
  meta: {
    id: 'skill-frontmatter-unknown-keys',
    name: 'Skill Frontmatter Unknown Keys',
    description: 'Unknown key in SKILL.md frontmatter',
    category: 'Skills',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.3.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-frontmatter-unknown-keys',
    docs: {
      strict: true,
      summary:
        "Warns when SKILL.md frontmatter contains keys the project's target agents don't read.",
      rationale:
        'Unknown keys are silently ignored, which often indicates a typo in a valid key name.',
      details:
        'All targets accept [Agent Skills fields](https://agentskills.io/specification) such ' +
        'as `name`, `description` and `allowed-tools`. claudelint also accepts `version` and ' +
        '`tags`.\n\n' +
        '**Claude Code** — Including `"claude-code"` in `targets` enables extra keys such as ' +
        '`argument-hint`, `model` and `hooks`.\n\n' +
        '**Codex** — With only `"codex"` selected, claudelint flags Claude Code extensions ' +
        'because Codex ignores them. Unrecognized keys can hide spelling mistakes.',
      examples: {
        incorrect: [
          {
            description: 'Frontmatter with a typo in a key name',
            code: '---\nname: deploy\ndescription: Deploys the application\ncontxt: fork\n---',
          },
          {
            description: 'Frontmatter with a completely unknown key',
            code: '---\nname: deploy\ndescription: Deploys the application\nauthor: Jane Doe\n---',
          },
        ],
        correct: [
          {
            description: 'Frontmatter using only recognized keys',
            code: '---\nname: deploy\ndescription: Deploys the application\nallowed-tools:\n  - Bash\n---',
          },
          {
            description: 'Arbitrary values belong under metadata, which every client accepts',
            code: '---\nname: deploy\ndescription: Deploys the application\nmetadata:\n  author: Jane Doe\n---',
          },
        ],
      },
      howToFix:
        'Correct misspelled keys and move custom values under `metadata`. Remove Claude Code ' +
        'extensions from Codex-only skills, or include `"claude-code"` in `targets` for shared ' +
        'skills.',
      relatedRules: ['skill-description', 'skill-allowed-tools'],
    },
  },

  validate: (context: RuleContext) => {
    const { filePath, fileContent } = context;

    // Only validate SKILL.md files
    if (!filePath.endsWith('SKILL.md')) {
      return;
    }

    // Use shared utility backed by js-yaml for proper YAML parsing
    const { frontmatter } = extractFrontmatter(fileContent);
    if (!frontmatter || typeof frontmatter !== 'object') {
      return;
    }

    const targetsClaudeCode = (context.targets ?? ['claude-code']).includes('claude-code');

    for (const key of Object.keys(frontmatter)) {
      if (SHARED_KEYS.has(key) || (targetsClaudeCode && CLAUDE_CODE_KEYS.has(key))) {
        continue;
      }
      context.report({
        message: CLAUDE_CODE_KEYS.has(key)
          ? `"${key}" is a Claude Code field, and Codex doesn't read it`
          : `Unknown frontmatter key: "${key}"`,
      });
    }
  },
};
