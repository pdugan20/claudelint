/**
 * Rule: claude-md-import-circular
 *
 * Detects circular imports between Claude.md files that would cause
 * infinite loops during import resolution.
 */

import { Rule } from '../../types/rule';
import { walkImports } from '../../utils/filesystem/imports';
import { minimatch } from 'minimatch';
import { isReadByClaudeCode } from '../../utils/rules/helpers';

export const rule: Rule = {
  meta: {
    id: 'claude-md-import-circular',
    name: 'Circular Import',
    description: 'Circular import detected between Claude.md files',
    category: 'CLAUDE.md',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/claude-md/claude-md-import-circular',
    docs: {
      recommended: true,
      summary:
        'Detects circular `@path` import chains between CLAUDE.md files that would cause infinite loops.',
      rationale:
        'Circular imports cause infinite recursion during import resolution, crashing the tool.',
      details:
        'When CLAUDE.md files use `@path` imports to include other files, it is possible to ' +
        'create circular dependencies where file A imports file B, which imports file A again. ' +
        'This would cause infinite recursion during import resolution. This rule walks the full ' +
        'import tree, tracking each file in the chain. If a file appears twice in the same import ' +
        'path, a circular dependency is reported. The rule also detects self-imports where a file ' +
        'imports itself.',
      examples: {
        incorrect: [
          {
            description: 'File A imports file B, which imports file A (circular)',
            code:
              '# docs/api.md\n\n' +
              'API guidelines.\n\n' +
              '@docs/auth.md\n\n' +
              '# docs/auth.md\n\n' +
              'Auth guidelines.\n\n' +
              '@docs/api.md',
            language: 'markdown',
          },
          {
            description: 'A file that imports itself',
            code: '# docs/style.md\n\n' + 'Style guidelines.\n\n' + '@docs/style.md',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'A linear import chain with no cycles',
            code: '# CLAUDE.md\n\n' + '@docs/api.md\n' + '@docs/auth.md',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'Remove the import that creates the cycle. Reorganize shared content into a separate ' +
        'file that both files can import independently, or merge the circularly dependent files ' +
        'into a single file.',
      whenNotToUse:
        'There is no reason to disable this rule. Circular imports always indicate a structural ' +
        'problem that should be resolved.',
      relatedRules: [
        'claude-md-import-missing',
        'claude-md-import-depth-exceeded',
        'claude-md-import-read-failed',
      ],
    },
  },

  validate: async (context) => {
    // Claude Code-only check: skip files only Codex reads.
    if (!isReadByClaudeCode(context)) {
      return;
    }

    const { options } = context;
    const allowSelfReference = options?.allowSelfReference === true;
    const patterns = (options?.ignorePatterns as string[] | undefined) ?? [];
    await walkImports(
      context,
      ({ from, target, path, circular, issue }) => {
        if (from === target) {
          if (!allowSelfReference) context.report(issue(`File imports itself: ${path}`));
        } else if (circular) {
          context.report(issue(`Circular import detected: ${path}`));
        }
      },
      { ignore: (file) => patterns.some((pattern) => minimatch(file, pattern)) }
    );
  },
};
