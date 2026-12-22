/**
 * Rule: skill-body-long-code-block
 *
 * Warns when SKILL.md body contains code blocks exceeding a threshold,
 * suggesting they be moved to reference files for progressive disclosure.
 */

import { Rule } from '../../types/rule';
import { extractBodyWithOffset, markdownLines } from '../../utils/formats/markdown';
import { z } from 'zod';

/**
 * Options for skill-body-long-code-block rule
 */
export interface SkillBodyLongCodeBlockOptions {
  /** Maximum code block lines before warning (default: 40) */
  maxLines?: number;
}

export const rule: Rule = {
  meta: {
    id: 'skill-body-long-code-block',
    name: 'Skill Body Long Code Block',
    description: 'Long code blocks in SKILL.md should be moved to reference files',
    category: 'Skills',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-body-long-code-block',
    schema: z.object({
      maxLines: z.number().positive().int().optional(),
    }),
    defaultOptions: {
      maxLines: 40,
    },
    docs: {
      strict: true,
      summary: 'Warns when code blocks in a SKILL.md body exceed a configurable line threshold.',
      rationale:
        'Oversized code blocks bloat the skill payload and waste context window tokens during execution.',
      details:
        'The limit applies to lines inside each fenced code block in `SKILL.md`. A block ' +
        'longer than `maxLines` (40 by default) triggers a warning. The opening and closing ' +
        'fences do not count.',
      examples: {
        incorrect: [
          {
            description: 'Over the limit with `maxLines` set to 2',
            code: '---\nname: release-check\ndescription: Checks a release before publication\n---\n\n```bash\nnpm ci\nnpm test\nnpm run build\n```',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'Within the limit with `maxLines` set to 2',
            code: '---\nname: release-check\ndescription: Checks a release before publication\n---\n\n```bash\nnpm ci\nnpm test\n```',
            language: 'markdown',
          },
          {
            description: 'Long code moved to a reference file',
            code: '---\nname: setup\ndescription: Sets up the development environment\n---\n\n## Usage\n\nSee [full setup script](references/setup.sh) for the complete configuration.',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'Move the long code block into a file under the `references/` directory and link to it from ' +
        'the SKILL.md body. Keep only short, illustrative snippets inline.',
      optionExamples: [
        {
          description: 'Allow up to 40 lines per code block',
          config: { maxLines: 40 },
        },
        {
          description: 'Enforce a strict 10-line limit',
          config: { maxLines: 10 },
        },
      ],
      whenNotToUse:
        'Disable this rule if your skill requires inline code blocks that cannot be meaningfully ' +
        'extracted into separate reference files.',
      relatedRules: ['skill-body-too-long', 'skill-body-word-count'],
    },
  },

  validate: (context) => {
    const { filePath, fileContent, options } = context;

    if (!filePath.endsWith('SKILL.md')) return;

    const { body, offset } = extractBodyWithOffset(fileContent);
    if (!body) return;
    const maxLines = (options as SkillBodyLongCodeBlockOptions).maxLines ?? 40;
    let start = 0;
    for (const { kind, number } of markdownLines(body)) {
      if (kind === 'open') start = number;
      if (kind !== 'close') continue;
      const length = number - start - 1;
      if (length > maxLines) {
        context.report({
          message: `Code block too long (${length}/${maxLines} lines)`,
          line: offset + start,
        });
      }
    }
  },
};
