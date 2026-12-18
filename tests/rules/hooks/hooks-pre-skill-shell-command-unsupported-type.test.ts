/**
 * Tests for hooks-pre-skill-shell-command-unsupported-type rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/hooks/hooks-pre-skill-shell-command-unsupported-type';

const ruleTester = new ClaudeLintRuleTester();

/** Settings or hooks.json content with the given hook handlers on one event */
function hooksFor(event: string, handlers: unknown[]): string {
  return JSON.stringify({ hooks: { [event]: [{ matcher: 'Bash|PowerShell', hooks: handlers }] } });
}

describe('hooks-pre-skill-shell-command-unsupported-type', () => {
  it('should pass validation tests', async () => {
    await ruleTester.run('hooks-pre-skill-shell-command-unsupported-type', rule, {
      valid: [
        // command, http, and mcp_tool hooks run on PreSkillShellCommand
        {
          content: hooksFor('PreSkillShellCommand', [
            { type: 'command', command: './block-rm.sh', onFailure: 'block' },
            { type: 'http', url: 'https://example.com/check' },
            { type: 'mcp_tool', server: 'guard', tool: 'check' },
          ]),
          filePath: '/test/.claude/settings.json',
        },

        // A background logging hook is allowed: it can't block, and doesn't need to
        {
          content: hooksFor('PreSkillShellCommand', [
            { type: 'command', command: './log.sh', async: true },
          ]),
          filePath: '/test/hooks/hooks.json',
        },

        // prompt hooks are fine on other events
        {
          content: hooksFor('PreToolUse', [{ type: 'prompt', prompt: 'Is this safe?' }]),
          filePath: '/test/.claude/settings.json',
        },

        // Malformed JSON is reported by the schema
        {
          content: '{ "hooks": ',
          filePath: '/test/.claude/settings.json',
        },
      ],

      invalid: [
        // prompt hook
        {
          content: hooksFor('PreSkillShellCommand', [{ type: 'prompt', prompt: 'Is this safe?' }]),
          filePath: '/test/.claude/settings.json',
          errors: [
            {
              message:
                'PreSkillShellCommand cannot run "prompt" hooks and blocks every matched command',
            },
          ],
        },

        // agent hook alongside a supported one
        {
          content: hooksFor('PreSkillShellCommand', [
            { type: 'command', command: './block-rm.sh' },
            { type: 'agent', prompt: 'Review this command' },
          ]),
          filePath: '/test/hooks/hooks.json',
          errors: [
            {
              message:
                'PreSkillShellCommand cannot run "agent" hooks and blocks every matched command',
            },
          ],
        },
      ],
    });
  });
});
