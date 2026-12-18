/**
 * Rule: claude-md-import-in-code-block
 *
 * Errors when import statements are found inside fenced code blocks.
 * Imports in code blocks are not processed by Claude Code and will be ignored.
 */

import { Rule } from '../../types/rule';
import { isImportPath } from '../../utils/patterns';
import { isReadByClaudeCode } from '../../utils/rules/helpers';

/**
 * Import in code block validation rule implementation
 */
export const rule: Rule = {
  meta: {
    id: 'claude-md-import-in-code-block',
    name: 'Import In Code Block',
    description: 'Import statement found inside code block',
    category: 'CLAUDE.md',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/claude-md/claude-md-import-in-code-block',
    docs: {
      recommended: true,
      summary:
        'Errors when `@path` imports appear inside fenced code blocks where they are not processed.',
      rationale:
        'Imports inside code fences are treated as literal text and silently ignored, leaving instructions incomplete.',
      details:
        'Claude Code processes `@path` imports to include content from other files. However, ' +
        'when an `@path` import appears inside a fenced code block (``` or ~~~), it is treated as ' +
        'literal text and will not be resolved. This is almost always a mistake -- the author ' +
        'intended the import to be active but accidentally placed it inside a code fence. This ' +
        'rule scans for `@` references inside code blocks and reports them so the import can be ' +
        'moved outside the fence.',
      examples: {
        incorrect: [
          {
            description: 'An `@path` import inside a fenced code block (will not be processed)',
            code: '# CLAUDE.md\n\n' + '```markdown\n' + '@docs/testing.md\n' + '```',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'An `@path` import outside of code blocks (will be processed)',
            code: '# CLAUDE.md\n\n' + '@docs/testing.md',
            language: 'markdown',
          },
          {
            description: 'Documenting import syntax in a code block with explanatory text',
            code:
              '# CLAUDE.md\n\n' +
              '@docs/testing.md\n\n' +
              'Import syntax example:\n\n' +
              '```text\n' +
              '# This is just documentation, not an active import\n' +
              '```',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'Move the `@path` import outside of the code block. If the import is inside a code ' +
        'block as documentation or an example, this is a false positive and the warning can be ' +
        'ignored.',
      whenNotToUse:
        'Disable this rule if your CLAUDE.md includes code block examples that intentionally ' +
        'show import syntax for documentation purposes.',
      relatedRules: ['claude-md-import-missing', 'claude-md-import-circular'],
    },
  },

  validate: (context) => {
    // Claude Code-only check: skip files only Codex reads.
    if (!isReadByClaudeCode(context)) {
      return;
    }

    const { fileContent } = context;
    const lines = fileContent.split('\n');

    // Track code block boundaries and search for imports inside them
    let inCodeBlock = false;
    let fenceChar = '';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      // Track code block boundaries (backtick and tilde fences)
      if (!inCodeBlock) {
        if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
          inCodeBlock = true;
          fenceChar = trimmed[0];
          continue;
        }
        continue; // Outside code block — skip
      }

      // Check for closing fence (must match opening fence character)
      if (
        (fenceChar === '`' && trimmed.startsWith('```') && !trimmed.startsWith('````')) ||
        (fenceChar === '~' && trimmed.startsWith('~~~') && !trimmed.startsWith('~~~~'))
      ) {
        inCodeBlock = false;
        fenceChar = '';
        continue;
      }

      // Inside a code block — search for import-like @references
      for (const match of line.matchAll(/(?:^|\s)@(\S+)/g)) {
        const path = match[1];
        if (isImportPath(path)) {
          context.report({
            message: `Import inside code block: ${path}`,
            line: i + 1,
          });
        }
      }
    }
  },
};
