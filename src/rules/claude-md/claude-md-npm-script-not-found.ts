/**
 * Rule: claude-md-npm-script-not-found
 *
 * Errors when CLAUDE.md references `npm run <script>` but the script
 * does not exist in the nearest package.json.
 */

import { Rule } from '../../types/rule';
import { dirname } from 'path';
import { extractNpmRunReferences, findPackageScripts } from '../../utils/npm-scripts';

export const rule: Rule = {
  meta: {
    id: 'claude-md-npm-script-not-found',
    name: 'npm Script Not Found',
    description: 'Referenced npm or pnpm script is missing from the nearest package.json',
    category: 'CLAUDE.md',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/claude-md/claude-md-npm-script-not-found',
    docs: {
      recommended: true,
      summary:
        'Errors when CLAUDE.md references `npm run` scripts that do not exist in package.json.',
      rationale:
        'Claude Code will fail at runtime when it tries to execute a non-existent npm script from CLAUDE.md.',
      details:
        'claudelint checks `npm run` and `pnpm run` commands against the `scripts` object in ' +
        'the nearest `package.json`. Common flags before the script name are allowed.\n\n' +
        'Commands that select another directory or workspace, run recursively, use ' +
        '`--if-present` or compute the script name dynamically are skipped.',
      examples: {
        incorrect: [
          {
            description: 'Referencing a script that does not exist in package.json',
            code: '# Testing\n\n' + 'Run the tests:\n\n' + '```bash\n' + 'npm run tets\n' + '```',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'Referencing a script that exists in package.json',
            code: '# Testing\n\n' + 'Run the tests:\n\n' + '```bash\n' + 'npm run test\n' + '```',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'Match the command to a script in the nearest `package.json`. Update a renamed script ' +
        'or add the missing entry to `scripts`.',
      whenNotToUse:
        'Disable this rule if your CLAUDE.md references scripts from a different package.json ' +
        'than the nearest one (e.g., in a monorepo where CLAUDE.md is at the root but scripts ' +
        'are in a sub-package).',
      relatedRules: ['claude-md-file-reference-invalid'],
    },
  },

  validate: (context) => {
    const { filePath, fileContent } = context;

    // Only validate CLAUDE.md files
    if (!filePath.endsWith('.md')) return;

    const scripts = findPackageScripts(dirname(filePath), context.dependsOn);
    if (!scripts) return; // No package.json found — skip silently

    const refs = extractNpmRunReferences(fileContent);

    for (const ref of refs) {
      if (!(ref.script in scripts)) {
        context.report({
          message: `npm script "${ref.script}" is referenced but does not exist in package.json`,
          line: ref.line,
          fix: `Add "${ref.script}" to package.json scripts or fix the reference`,
        });
      }
    }
  },
};
