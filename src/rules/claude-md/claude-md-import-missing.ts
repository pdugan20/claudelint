/**
 * Rule: claude-md-import-missing
 *
 * Detects imports to non-existent Claude.md files.
 */

import { Rule } from '../../types/rule';
import { extractImportsWithLineNumbers } from '../../utils/formats/markdown';
import { resolveImportPath } from '../../utils/filesystem/imports';
import { stat } from 'fs/promises';
import { relative } from 'path';
import { isReadByClaudeCode } from '../../utils/rules/helpers';

export const rule: Rule = {
  meta: {
    id: 'claude-md-import-missing',
    name: 'Missing Import',
    description: 'Imported file does not exist',
    category: 'CLAUDE.md',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/claude-md/claude-md-import-missing',
    docs: {
      recommended: true,
      summary: 'Detects `@path` imports that reference files which do not exist.',
      rationale:
        'A broken import means Claude Code silently skips the content, leading to incomplete instructions.',
      details:
        'When a CLAUDE.md file uses an `@path` import to include another file, the referenced file ' +
        'must exist on disk. A missing import means Claude Code will silently skip the content, ' +
        'leading to incomplete instructions being loaded. This rule resolves each import path ' +
        'relative to the importing file and verifies the target exists. Common causes include ' +
        'typos in the path, renamed files, or files that were deleted but not removed from imports.',
      examples: {
        incorrect: [
          {
            description: 'An `@path` import referencing a file that does not exist',
            code: '# CLAUDE.md\n\n@docs/coding-standarts.md',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'An `@path` import referencing a file that exists on disk',
            code: '# CLAUDE.md\n\n@docs/coding-standards.md',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'Verify the import path is correct and the target file exists. Check for typos in ' +
        'the filename or directory. If the file was moved or renamed, update the `@path` import ' +
        'path to match. If the file was intentionally deleted, remove the `@path` import.',
      whenNotToUse:
        'There is no reason to disable this rule. Broken imports always indicate a problem ' +
        'that should be resolved.',
      relatedRules: ['claude-md-import-circular', 'claude-md-import-read-failed'],
    },
  },

  validate: async (context) => {
    // Claude Code-only check: skip files only Codex reads.
    if (!isReadByClaudeCode(context)) {
      return;
    }

    const { filePath, fileContent } = context;

    // Extract imports from markdown content
    const imports = extractImportsWithLineNumbers(fileContent);

    for (const importInfo of imports) {
      const resolvedPath = resolveImportPath(filePath, importInfo.path);

      // Check if imported file exists
      context.dependsOn?.(resolvedPath);
      try {
        await stat(resolvedPath);
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (code !== 'ENOENT' && code !== 'ENOTDIR') continue;
        const relPath = relative(context.projectRoot ?? process.cwd(), resolvedPath);
        context.report({
          message: `Imported file not found: ${importInfo.path}`,
          line: importInfo.line,
          fix: `Create the file at ${relPath} or fix the import path`,
        });
      }
    }
  },
};
