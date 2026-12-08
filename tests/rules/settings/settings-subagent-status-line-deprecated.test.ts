/**
 * Tests for settings-subagent-status-line-deprecated rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/settings/settings-subagent-status-line-deprecated';

const ruleTester = new ClaudeLintRuleTester();

const statusLine = { type: 'command', command: '~/.claude/subagent-status.sh' };

describe('settings-subagent-status-line-deprecated', () => {
  it('should pass validation tests', async () => {
    await ruleTester.run('settings-subagent-status-line-deprecated', rule, {
      valid: [
        // Main status line only
        {
          content: JSON.stringify({ statusLine: { type: 'command', command: 'status.sh' } }),
          filePath: '/test/.claude/settings.json',
        },

        // Key name appears only as a value
        {
          content: JSON.stringify({ env: { NOTE: 'subagentStatusLine' } }),
          filePath: '/test/.claude/settings.json',
        },

        // Not a settings file
        {
          content: JSON.stringify({ subagentStatusLine: statusLine }),
          filePath: '/test/.claude/config.json',
        },

        // Malformed JSON is reported by the schema
        {
          content: '{ "subagentStatusLine": ',
          filePath: '/test/.claude/settings.json',
        },
      ],

      invalid: [
        // settings.json, with the key on its own line
        {
          content: JSON.stringify({ model: 'opus', subagentStatusLine: statusLine }, null, 2),
          filePath: '/test/.claude/settings.json',
          errors: [
            {
              message: '"subagentStatusLine" is no longer a documented Claude Code setting',
              line: 3,
            },
          ],
        },

        // settings.local.json
        {
          content: JSON.stringify({ subagentStatusLine: statusLine }),
          filePath: '/test/.claude/settings.local.json',
          errors: [{ message: '"subagentStatusLine" is no longer a documented Claude Code setting' }],
        },
      ],
    });
  });
});
