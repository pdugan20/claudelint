/**
 * Rule: skill-description-max-length
 *
 * Warns when a skill description exceeds 1024 characters.
 * Long descriptions reduce readability in skill listings and menus.
 */

import { z } from 'zod';
import { Rule, RuleContext } from '../../types/rule';
import { extractFrontmatter } from '../../utils/formats/markdown';

export const rule: Rule = {
  meta: {
    id: 'skill-description-max-length',
    name: 'Skill Description Max Length',
    description: 'Skill description exceeds maximum character length',
    category: 'Skills',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.3.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-description-max-length',
    schema: z.object({
      maxLength: z.number().positive().int().optional(),
    }),
    defaultOptions: {
      maxLength: 1024,
    },
    docs: {
      strict: true,
      summary: 'Warns when a skill description exceeds the maximum character length.',
      rationale:
        'Long descriptions are truncated in skill listings and menus, hiding important context.',
      details:
        'A skill description longer than `maxLength` characters triggers a warning. The ' +
        'default is 1,024. This limit applies only to the `description` field in `SKILL.md` ' +
        'frontmatter. A shorter description is easier to scan in skill listings.',
      examples: {
        incorrect: [
          {
            description: 'Over the limit with `maxLength` set to 40',
            code: '---\nname: release-check\ndescription: Deploys the latest release to the staging environment after running tests.\n---',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'Within the limit with `maxLength` set to 40',
            code: '---\nname: release-check\ndescription: Deploys a release to staging.\n---',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'Shorten the `description` field to a concise summary. Move detailed information ' +
        'to the SKILL.md body or reference files.',
      optionExamples: [
        {
          description: 'Allow up to 2048 characters',
          config: { maxLength: 2048 },
        },
        {
          description: 'Enforce a strict 256-character limit',
          config: { maxLength: 256 },
        },
      ],
      whenNotToUse:
        'Disable this rule if your skill requires a longer description for adequate trigger phrase coverage ' +
        'and you accept reduced readability in listings.',
      relatedRules: ['skill-description', 'skill-description-quality'],
    },
  },

  validate: (context: RuleContext) => {
    const { filePath, fileContent, options } = context;

    // Only validate SKILL.md files
    if (!filePath.endsWith('SKILL.md')) {
      return;
    }

    // Use shared utility backed by js-yaml for proper YAML parsing
    const { frontmatter } = extractFrontmatter<{ description?: string }>(fileContent);
    if (!frontmatter?.description) {
      return;
    }

    const description = String(frontmatter.description);
    const maxLength = (options.maxLength as number) ?? 1024;

    const length = Array.from(description).length;
    if (length > maxLength) {
      context.report({
        message: `Description too long (${length}/${maxLength} characters)`,
      });
    }
  },
};
