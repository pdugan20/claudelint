/**
 * Rule: claude-md-filename-case-sensitive
 *
 * Detects case-only filename collisions that would cause issues on
 * case-insensitive filesystems (macOS/Windows).
 */

import { Rule } from '../../types/rule';
import { walkImports } from '../../utils/filesystem/imports';
import { basename, resolve } from 'path';

export const rule: Rule = {
  meta: {
    id: 'claude-md-filename-case-sensitive',
    name: 'Filename Case Collision',
    description:
      'Filename differs only in case from another file, causing conflicts on case-insensitive filesystems',
    category: 'CLAUDE.md',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/claude-md/claude-md-filename-case-sensitive',
    docs: {
      recommended: true,
      summary:
        'Detects import paths that differ only in letter case, causing conflicts on ' +
        'case-insensitive filesystems.',
      rationale:
        'Case-only filename conflicts cause different behavior on macOS/Windows vs. Linux, breaking cross-platform teams.',
      details:
        'On case-insensitive filesystems like macOS (HFS+/APFS) and Windows (NTFS), files named ' +
        '`Rules.md` and `rules.md` resolve to the same file. However, on Linux (ext4), they are ' +
        'distinct files. When a CLAUDE.md import tree contains paths that differ only in case, the ' +
        'project will behave differently depending on the operating system. This rule recursively ' +
        'walks the import tree and tracks all resolved paths in a case-insensitive map. If two ' +
        'imports resolve to paths that differ only in case, an error is reported.',
      examples: {
        incorrect: [
          {
            description: 'Two imports that differ only in case',
            code: '# CLAUDE.md\n\n' + '@docs/Git-Workflow.md\n' + '@docs/git-workflow.md',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'Imports with consistent, unique casing',
            code: '# CLAUDE.md\n\n' + '@docs/git-workflow.md\n' + '@docs/code-style.md',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'Rename one of the conflicting files so the names are distinct even when compared ' +
        'case-insensitively. Use a consistent naming convention (e.g., all lowercase with ' +
        'hyphens) for all imported files.',
      whenNotToUse:
        'Disable this rule only if your project exclusively targets Linux and you intentionally ' +
        'maintain files that differ only in case. This is rare and generally discouraged.',
      relatedRules: ['claude-md-import-missing', 'claude-md-import-circular'],
    },
  },

  validate: async (context) => {
    const root = resolve(context.filePath);
    const paths = new Map([[root.toLowerCase(), root]]);
    await walkImports(context, ({ target, issue }) => {
      const key = target.toLowerCase();
      const existing = paths.get(key);
      if (existing && existing !== target) {
        context.report(issue(`Case collision: "${basename(target)}" vs "${basename(existing)}"`));
      } else {
        paths.set(key, target);
      }
    });
  },
};
