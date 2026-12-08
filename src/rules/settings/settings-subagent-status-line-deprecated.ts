/**
 * Rule: settings-subagent-status-line-deprecated
 *
 * Flags subagentStatusLine, which the Claude Code settings and status line docs no longer
 * document. The settings schema drops keys it does not model, so without this rule an
 * existing value would pass silently and unvalidated.
 * Authority: docs-baseline/settings-reference.md (December 2026 refresh removed the key).
 */

import { Rule } from '../../types/rule';
import { readSettings } from '../../utils/validators/settings';
import { findLinesMatching } from '../../utils/rules/helpers';

/**
 * Warns when settings still configure subagentStatusLine
 */
export const rule: Rule = {
  meta: {
    id: 'settings-subagent-status-line-deprecated',
    name: 'Settings Subagent Status Line Deprecated',
    description: 'subagentStatusLine is no longer a documented Claude Code setting',
    category: 'Settings',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.11.0',
    docUrl: 'https://claudelint.com/rules/settings/settings-subagent-status-line-deprecated',
    docs: {
      recommended: true,
      summary: 'Warns when settings.json still sets the undocumented subagentStatusLine key.',
      rationale:
        'Claude Code removed subagentStatusLine from its settings and status line documentation, ' +
        'so current versions may ignore it and claudelint no longer validates its shape.',
      details:
        'The `subagentStatusLine` setting rewrote rows in the subagent task display with a ' +
        'custom command. The Claude Code settings reference and status line page no longer ' +
        'document it. This rule checks `settings.json` and `settings.local.json` and warns when ' +
        'the key is still present.',
      examples: {
        incorrect: [
          {
            description: 'Settings that still configure a subagent status line',
            code:
              '{\n' +
              '  "subagentStatusLine": {\n' +
              '    "type": "command",\n' +
              '    "command": "~/.claude/subagent-status.sh"\n' +
              '  }\n' +
              '}',
            language: 'json',
          },
        ],
        correct: [
          {
            description: 'Settings that configure only the main status line',
            code:
              '{\n' +
              '  "statusLine": {\n' +
              '    "type": "command",\n' +
              '    "command": "~/.claude/statusline.sh"\n' +
              '  }\n' +
              '}',
            language: 'json',
          },
        ],
      },
      howToFix: 'Remove the `subagentStatusLine` key from the settings file.',
      whenNotToUse:
        'Disable this rule when the settings file must keep working with older Claude Code ' +
        'versions that still read `subagentStatusLine`.',
      relatedRules: ['plugin-settings-deprecated'],
    },
  },

  validate: (context) => {
    const { filePath, fileContent } = context;

    const settings = readSettings(filePath, fileContent);
    if (!settings || !('subagentStatusLine' in settings)) return;

    const [keyLine] = findLinesMatching(fileContent, /"subagentStatusLine"\s*:/);
    context.report({
      message: '"subagentStatusLine" is no longer a documented Claude Code setting',
      line: keyLine?.line,
    });
  },
};
