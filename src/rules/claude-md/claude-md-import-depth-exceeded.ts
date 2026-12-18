/**
 * Rule: claude-md-import-depth-exceeded
 *
 * Reports `@path` import chains deeper than Claude Code follows. Claude Code's memory docs
 * say imported files can import other files "with a maximum depth of four hops", so files
 * past that don't load. tests/upstream/instruction-size.test.ts fails if the docs change it.
 */

import { Rule } from '../../types/rule';
import { extractImportsWithLineNumbers } from '../../utils/formats/markdown';
import { fileExists, resolvePath, readFileContent } from '../../utils/filesystem/files';
import { dirname } from 'path';
import { z } from 'zod';
import { isReadByClaudeCode } from '../../utils/rules/helpers';

/** Claude Code follows imports up to four hops from the file that starts the chain. */
export const DEFAULT_MAX_DEPTH = 4;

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

    const { filePath, fileContent, options } = context;
    const maxDepth = (options as ClaudeMdImportDepthExceededOptions).maxDepth ?? DEFAULT_MAX_DEPTH;

    // Check imports recursively
    await checkImportDepth(context, filePath, fileContent, 0, maxDepth, new Set());
  },
};

async function checkImportDepth(
  context: Parameters<Rule['validate']>[0],
  filePath: string,
  content: string,
  depth: number,
  maxDepth: number,
  visited: Set<string>
): Promise<void> {
  if (depth > maxDepth) {
    context.report({
      message: `Import depth exceeds maximum (${maxDepth})`,
    });
    return;
  }

  // Prevent infinite recursion
  if (visited.has(filePath)) {
    return;
  }
  visited.add(filePath);

  // Extract imports
  const imports = extractImportsWithLineNumbers(content);

  for (const importInfo of imports) {
    // Resolve import path
    const baseDir = dirname(filePath);
    const resolvedPath = resolvePath(baseDir, importInfo.path);

    // Check if file exists
    context.dependsOn?.(resolvedPath);
    const exists = await fileExists(resolvedPath);
    if (!exists) {
      continue; // Missing file handled by claude-md-import-missing
    }

    // Read and recurse
    try {
      const importedContent = await readFileContent(resolvedPath);
      await checkImportDepth(context, resolvedPath, importedContent, depth + 1, maxDepth, visited);
    } catch {
      // Read errors handled by claude-md-import-read-failed
      continue;
    }
  }
}
