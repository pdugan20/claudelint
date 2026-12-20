/**
 * Rule: claude-md-import-depth-exceeded
 *
 * Reports `@path` import chains deeper than Claude Code follows. Claude Code's memory docs
 * say imported files can import other files "with a maximum depth of four hops", so files
 * past that don't load. tests/upstream/instruction-size.test.ts fails if the docs change it.
 */

import { Rule } from '../../types/rule';
import { MAX_IMPORT_HOPS, walkImports } from '../../utils/filesystem/imports';
import { z } from 'zod';
import { isReadByClaudeCode } from '../../utils/rules/helpers';

/** Claude Code follows imports up to four hops from the file that starts the chain. */
export const DEFAULT_MAX_DEPTH = MAX_IMPORT_HOPS;

/**
 * Options for claude-md-import-depth-exceeded rule
 */
export interface ClaudeMdImportDepthExceededOptions {
  /** Maximum import depth before reporting error (default: 4) */
  maxDepth?: number;
}

export const rule: Rule = {
  meta: {
    id: 'claude-md-import-depth-exceeded',
    name: 'CLAUDE.md Import Depth Exceeded',
    description: 'Import chain is deeper than Claude Code follows',
    category: 'CLAUDE.md',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/claude-md/claude-md-import-depth-exceeded',
    schema: z.object({
      maxDepth: z.number().positive().int().optional(),
    }),
    defaultOptions: {
      maxDepth: DEFAULT_MAX_DEPTH,
    },
    docs: {
      recommended: true,
      summary: 'Errors when an `@path` import chain goes deeper than Claude Code follows.',
      rationale:
        "Claude Code follows imports only four hops deep, so files past that silently don't load.",
      details:
        'Imported files can import other files, up to four hops from the CLAUDE.md that starts ' +
        "the chain. Claude Code doesn't load files past that, and nothing tells you they were " +
        'skipped. This rule follows `@path` imports and reports a chain deeper than `maxDepth` ' +
        '(default: 4). With the default, CLAUDE.md can import A, which imports B, which imports ' +
        'C, which imports D. If D imports E, E is reported, because Claude Code would not load it.',
      examples: {
        incorrect: [
          {
            description: 'An import chain five hops deep',
            code:
              '# CLAUDE.md\n' +
              '@docs/a.md\n\n' +
              '# a.md imports b.md, b.md imports c.md,\n' +
              '# c.md imports d.md, d.md imports e.md --\n' +
              '# e.md is five hops away and is not loaded',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'A flat import structure with minimal nesting',
            code: '# CLAUDE.md\n\n' + '@docs/git.md\n' + '@docs/testing.md\n' + '@docs/api.md',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'Flatten the import hierarchy by importing files directly from the main CLAUDE.md ' +
        'instead of chaining imports through intermediate files. If files genuinely need to share ' +
        'content, extract the shared content into a common file imported by both.',
      optionExamples: [
        {
          description: 'Strict mode: limit to 3 levels of nesting',
          config: { maxDepth: 3 },
        },
      ],
      whenNotToUse:
        "Keep this rule on, since Claude Code doesn't load files past four hops whatever the " +
        'configuration. Lower `maxDepth` if you want to keep chains shallower than that.',
      relatedRules: ['claude-md-import-circular', 'claude-md-import-missing'],
    },
  },

  validate: async (context) => {
    // Claude Code-only check: skip files only Codex reads.
    if (!isReadByClaudeCode(context)) {
      return;
    }

    const { options } = context;
    const maxDepth = (options as ClaudeMdImportDepthExceededOptions).maxDepth ?? DEFAULT_MAX_DEPTH;

    await walkImports(
      context,
      ({ depth, issue }) => {
        if (depth > maxDepth) context.report(issue(`Import depth exceeds maximum (${maxDepth})`));
      },
      { maxDepth }
    );
  },
};
