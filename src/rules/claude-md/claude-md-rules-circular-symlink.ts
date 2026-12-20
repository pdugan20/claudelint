/**
 * Rule: claude-md-rules-circular-symlink
 *
 * Detects circular symlinks that would cause infinite loops during
 * import resolution.
 */

import { Rule } from '../../types/rule';
import { walkImports } from '../../utils/filesystem/imports';
import { basename, dirname, isAbsolute, join, sep } from 'path';
import { lstat, readlink, realpath, stat } from 'fs/promises';
import { z } from 'zod';
import { isReadByClaudeCode } from '../../utils/rules/helpers';

/**
 * Options for claude-md-rules-circular-symlink rule
 */
export interface ClaudeMdRulesCircularSymlinkOptions {
  /** Maximum number of symlinks to follow (default: 100) */
  maxSymlinkDepth?: number;
}

export const rule: Rule = {
  meta: {
    id: 'claude-md-rules-circular-symlink',
    name: 'Circular Symlink',
    description: 'Import path contains a circular or excessive symlink chain',
    category: 'CLAUDE.md',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/claude-md/claude-md-rules-circular-symlink',
    schema: z.object({
      maxSymlinkDepth: z.number().positive().int().optional(),
    }),
    defaultOptions: {
      maxSymlinkDepth: 100,
    },
    docs: {
      recommended: true,
      summary: 'Detects circular symlinks and long symlink chains in import paths.',
      rationale:
        'A cycle prevents the imported file from loading. Long chains can exceed the file system limit.',
      details:
        'The rule follows the links in an import path. A repeated path indicates a cycle. ' +
        'A chain longer than `maxSymlinkDepth` (100 by default) gets a separate depth diagnostic. ' +
        'An operating system limit can also prevent the path from resolving. ' +
        'Missing targets are reported by `claude-md-import-missing`.',
      examples: {
        incorrect: [
          {
            description: 'An import that resolves to a circular symlink',
            code:
              '# CLAUDE.md\n\n' +
              '@docs/shared.md\n\n' +
              '# Where shared.md is a symlink:\n' +
              '# docs/shared.md -> ../other/shared.md -> ../docs/shared.md',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'An import that resolves to a regular file or a non-circular symlink',
            code: '# CLAUDE.md\n\n' + '@docs/coding-standards.md',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'Remove or recreate the symlink so it points to the correct target without creating a ' +
        'cycle. Use `ls -la` to inspect the symlink chain and `readlink -f` to see the final ' +
        'resolved path. Replace the circular symlink with a regular file or a symlink that ' +
        'terminates at a real file.',
      optionExamples: [
        {
          description: 'Allow up to 50 symlink hops',
          config: { maxSymlinkDepth: 50 },
        },
      ],
      whenNotToUse:
        'Disable this rule only if your project does not use symlinks for any imported files.',
      relatedRules: ['claude-md-import-circular', 'claude-md-import-missing'],
    },
  },

  validate: async (context) => {
    // Claude Code-only check: skip files only Codex reads.
    if (!isReadByClaudeCode(context)) {
      return;
    }

    const { options } = context;
    const maxDepth = (options as ClaudeMdRulesCircularSymlinkOptions).maxSymlinkDepth ?? 100;

    await walkImports(
      context,
      async ({ target, path, issue }) => {
        const problem = await symlinkIssue(target, maxDepth, context.dependsOn);
        if (problem) context.report(issue(`${problem}: ${path}`));
      },
      { checkReads: true }
    );
  },
};

/** Inspect each link before following it. stat alone cannot distinguish a cycle from a long chain. */
async function symlinkIssue(
  file: string,
  maxDepth: number,
  dependsOn?: (file: string) => void
): Promise<string | undefined> {
  const visited = new Set<string>();
  let current = file;
  try {
    while (true) {
      dependsOn?.(current);
      // A relative link is relative to its physical directory. Let the file system
      // resolve intermediate links before interpreting any subsequent '..' segment.
      const parent = dirname(current);
      let physical: string;
      try {
        physical = await realpath(parent);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ELOOP' || parent === current) throw error;
        // An ancestor itself cannot resolve. Inspect that chain to tell why.
        current = parent;
        continue;
      }
      const path = join(physical, basename(current));
      if (visited.has(path)) return 'Circular symlink detected';
      const info = await lstat(path);
      if (!info.isSymbolicLink()) {
        // The host may follow fewer links than the configured budget.
        if (visited.size) await stat(file);
        return;
      }
      if (visited.size >= maxDepth) return `Symlink depth exceeds ${maxDepth}`;
      visited.add(path);
      const target = await readlink(path);
      current = isAbsolute(target) ? target : physical + sep + target;
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ELOOP') return 'System symlink limit reached';
    return;
  }
}
