/**
 * Rule: claude-md-size
 *
 * Reports instruction files over Claude Code's per-file size limit. Claude Code reads only
 * the first 40,000 characters of a CLAUDE.md or rules file that loads on demand (with a
 * 200K context window), and warns at startup about instruction files over the
 * recommended length.
 *
 * Source: https://code.claude.com/docs/en/memory ("My CLAUDE.md is too large" and
 * "Claude ignores the end of my subdirectory CLAUDE.md"). tests/upstream/instruction-size
 * .test.ts fails if the baseline stops stating the 40,000-character limit.
 */

import { Rule } from '../../types/rule';
import { z } from 'zod';
import { isReadByClaudeCode } from '../../utils/rules/helpers';

/** Claude Code's per-file limit for files that load on demand, with a 200K context window. */
export const DEFAULT_MAX_SIZE = 40000;

/**
 * Options for claude-md-size rule
 */
export interface ClaudeMdSizeOptions {
  /** Maximum file size in characters (default: 40000) */
  maxSize?: number;
}

/**
 * CLAUDE.md size rule implementation
 */
export const rule: Rule = {
  meta: {
    id: 'claude-md-size',
    name: 'CLAUDE.md File Size',
    description: "Instruction file is over Claude Code's per-file size limit",
    category: 'CLAUDE.md',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/claude-md/claude-md-size',
    schema: z.object({
      maxSize: z.number().positive().int().optional(),
    }),
    defaultOptions: {
      maxSize: DEFAULT_MAX_SIZE,
    },
    docs: {
      recommended: true,
      summary:
        "Warns when a CLAUDE.md, rules file or AGENTS.md is over Claude Code's per-file size limit.",
      rationale:
        'Claude Code reads only the first 40,000 characters of instruction files that load on demand, and warns about long instruction files at startup.',
      details:
        'With a 200K context window, Claude Code reads only the first 40,000 characters of a ' +
        'subdirectory CLAUDE.md or a rules file that loads on demand, and the rest stays out of ' +
        'context unless Claude chooses to read it. The limit is higher with a 1M context window. ' +
        'Claude Code also warns at startup and in `/status` when an instruction file is over the ' +
        'recommended length, and its docs suggest keeping each CLAUDE.md under 200 lines.\n\n' +
        'This rule counts the characters in the content being linted, including stdin and ' +
        'unsaved API input, and reports files at or above `maxSize` (40,000 by default). It ' +
        'checks every CLAUDE.md, CLAUDE.local.md and rules file, and each AGENTS.md claudelint ' +
        'validates. Codex has its own budget for AGENTS.md: it stops adding project instruction ' +
        'files once their combined size reaches `project_doc_max_bytes`, 32 KiB by default.\n\n' +
        "Splitting a file with `@path` imports doesn't help, because imported files load with " +
        'the file that imports them.',
      examples: {
        incorrect: [
          {
            description:
              'A CLAUDE.md over 40,000 characters with every area of the codebase inlined',
            code: '# CLAUDE.md\n\n<!-- 40,000+ characters -->\n## Coding Standards\n...(thousands of lines)...\n## API Conventions\n...(thousands of lines)...\n## Database Migrations\n...(thousands of lines)...',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'CLAUDE.md keeps the instructions every session needs',
            code: '# Project instructions\n\nCore project instructions go here.',
            language: 'markdown',
          },
          {
            description:
              '.claude/rules/api-conventions.md holds area-specific instructions and loads only when Claude works with matching files. The frontmatter must start on the first line',
            code: '---\npaths:\n  - "src/api/**"\n---\n\n# API conventions\n\nAPI conventions go here.',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'Move instructions that matter for only part of the codebase into rules files in ' +
        '`.claude/rules/` with a `paths` field, so they load only when Claude works with ' +
        'matching files. Trim content Claude can work out from the codebase, such as directory ' +
        "layouts and dependency lists. Claude Code's `/doctor` command proposes trims for a " +
        'checked-in CLAUDE.md. Each rules file has its own limit, so keep each one under it too.',
      optionExamples: [
        {
          description: 'Warn early, at 30,000 characters',
          config: { maxSize: 30000 },
        },
        {
          description: 'Allow up to 150,000 characters when every session uses a 1M context window',
          config: { maxSize: 150000 },
        },
      ],
      options: {
        maxSize: {
          type: 'number',
          description: 'Maximum file size in characters (default: 40000)',
          default: DEFAULT_MAX_SIZE,
          examples: [
            {
              description: 'Warn early, at 30,000 characters',
              config: { maxSize: 30000 },
            },
            {
              description:
                'Allow up to 150,000 characters when every session uses a 1M context window',
              config: { maxSize: 150000 },
            },
          ],
        },
      },
      whenNotToUse:
        "If every session uses a 1M context window, raise `maxSize` to that window's limit " +
        'instead of turning the rule off.',
      relatedRules: ['claude-md-content-too-many-sections', 'claude-md-paths'],
      furtherReading: [
        {
          title: 'Claude Code: My CLAUDE.md is too large',
          url: 'https://code.claude.com/docs/en/memory#my-claude-md-is-too-large',
        },
        {
          title: 'Codex: Custom instructions with AGENTS.md',
          url: 'https://learn.chatgpt.com/docs/agent-configuration/agents-md',
        },
      ],
    },
  },

  validate: (context) => {
    // Claude Code-only check: skip files only Codex reads.
    if (!isReadByClaudeCode(context)) {
      return;
    }

    const { fileContent, options } = context;

    const maxSize = (options as ClaudeMdSizeOptions).maxSize ?? DEFAULT_MAX_SIZE;
    // Characters as `wc -m` counts them, which is what Claude Code's docs measure.
    const size = Array.from(fileContent).length;

    if (size >= maxSize) {
      context.report({
        message: `File has ${size} characters (limit ${maxSize})`,
        fix: 'Move area-specific instructions into path-scoped files in .claude/rules/',
      });
    }
  },
};
