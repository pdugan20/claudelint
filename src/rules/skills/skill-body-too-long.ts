/**
 * Rule: skill-body-too-long
 *
 * Warns when SKILL.md body content exceeds recommended length.
 */

import { Rule } from '../../types/rule';
import { extractBodyContent } from '../../utils/formats/markdown';
import { z } from 'zod';

/**
 * Options for skill-body-too-long rule
 */
export interface SkillBodyTooLongOptions {
  /** Maximum body length in lines before warning (default: 500) */
  maxLines?: number;
}

/**
 * Validates SKILL.md body length
 */
export const rule: Rule = {
  meta: {
    id: 'skill-body-too-long',
    name: 'Skill Body Too Long',
    description: 'SKILL.md body exceeds the configured line limit',
    category: 'Skills',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-body-too-long',
    schema: z.object({
      maxLines: z.number().positive().int().optional(),
    }),
    defaultOptions: {
      maxLines: 500,
    },
    docs: {
      strict: true,
      summary: 'Warns when a SKILL.md body exceeds the maximum number of lines.',
      rationale:
        'Overly long skill bodies consume excessive context window space and slow down skill loading.',
      details:
        'The line count starts after the YAML frontmatter in `SKILL.md`. claudelint warns when ' +
        'the body exceeds `maxLines`, which defaults to 500. Moving detailed reference ' +
        'material to linked files keeps the instructions easier to scan.',
      examples: {
        incorrect: [
          {
            description: 'Over the limit with `maxLines` set to 4',
            code: '---\nname: release-check\ndescription: Checks a release before publication\n---\n\nCheck the release branch.\nRun the tests.\nBuild the package.\nReview the output.\nPublish the package.\nRecord the version.',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'Within the limit with `maxLines` set to 4',
            code: '---\nname: release-check\ndescription: Checks a release before publication\n---\n\nRun the release checklist.',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'Move detailed documentation, long code examples, and reference material into separate files ' +
        'under a `references/` directory. Link to these files from your SKILL.md so the AI model ' +
        'can load them on demand.',
      options: {
        maxLines: {
          type: 'number',
          description: 'Maximum number of lines allowed in the SKILL.md body',
          default: 500,
        },
      },
      optionExamples: [
        {
          description: 'Allow up to 800 lines in the body',
          config: { maxLines: 800 },
        },
        {
          description: 'Enforce a stricter 300-line limit',
          config: { maxLines: 300 },
        },
      ],
      whenNotToUse:
        'Disable this rule if your skill genuinely requires a large inline body and splitting ' +
        'into reference files would harm usability.',
      relatedRules: ['skill-body-word-count'],
    },
  },

  validate: (context) => {
    const { filePath, fileContent, options } = context;

    // Only validate SKILL.md files
    if (!filePath.endsWith('SKILL.md')) {
      return;
    }

    // Extract body content (everything after frontmatter)
    const body = extractBodyContent(fileContent);
    if (!body) {
      return; // No body content or invalid frontmatter
    }

    const lines = body.split('\n');
    const maxLines = (options as SkillBodyTooLongOptions).maxLines ?? 500;

    // Check if body is too long
    if (lines.length > maxLines) {
      context.report({
        message: `Body too long (${lines.length} lines)`,
      });
    }
  },
};
