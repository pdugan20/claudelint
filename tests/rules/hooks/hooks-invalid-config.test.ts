/**
 * Tests for hooks-invalid-config rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/hooks/hooks-invalid-config';

const ruleTester = new ClaudeLintRuleTester();

/** Helper to create hooks.json content in object-keyed format */
function hooksJson(hooks: Record<string, unknown>): string {
  return JSON.stringify({ hooks });
}

describe('hooks-invalid-config', () => {
  it('should pass validation tests', async () => {
    await ruleTester.run('hooks-invalid-config', rule, {
      valid: [
        // Valid command hook
        {
          content: hooksJson({
            PreToolUse: [{ hooks: [{ type: 'command', command: 'npm test' }] }],
          }),
          filePath: '/test/hooks.json',
        },

        // Valid prompt hook
        {
          content: hooksJson({
            PermissionRequest: [
              { hooks: [{ type: 'prompt', prompt: 'Are you sure you want to push?' }] },
            ],
          }),
          filePath: '/test/hooks.json',
        },

        // Valid agent hook
        {
          content: hooksJson({
            PostToolUse: [{ hooks: [{ type: 'agent', prompt: 'Verify all tests pass.' }] }],
          }),
          filePath: '/test/hooks.json',
        },

        // Hook with matcher
        {
          content: hooksJson({
            PreToolUse: [
              {
                matcher: 'Bash',
                hooks: [{ type: 'command', command: 'npm test' }],
              },
            ],
          }),
          filePath: '/test/hooks.json',
        },

        // Hook with valid timeout
        {
          content: hooksJson({
            PreToolUse: [{ hooks: [{ type: 'command', command: 'npm test', timeout: 30000 }] }],
          }),
          filePath: '/test/hooks.json',
        },

        // No hooks object
        {
          content: JSON.stringify({}),
          filePath: '/test/hooks.json',
        },
      ],

      invalid: [
        // Invalid hook type
        {
          content: hooksJson({
            PreToolUse: [{ hooks: [{ type: 'script', command: 'npm test' }] }],
          }),
          filePath: '/test/hooks.json',
          errors: [{ message: 'Invalid hook type' }],
        },

        // Command hook missing command field
        {
          content: hooksJson({
            PreToolUse: [{ hooks: [{ type: 'command' }] }],
          }),
          filePath: '/test/hooks.json',
          errors: [{ message: 'must have "command" field' }],
        },

        // Prompt hook missing prompt field
        {
          content: hooksJson({
            PermissionRequest: [{ hooks: [{ type: 'prompt' }] }],
          }),
          filePath: '/test/hooks.json',
          errors: [{ message: 'must have "prompt" field' }],
        },

        // Agent hook missing prompt field
        {
          content: hooksJson({
            PostToolUse: [{ hooks: [{ type: 'agent' }] }],
          }),
          filePath: '/test/hooks.json',
          errors: [{ message: 'must have "prompt" field' }],
        },

        // The invented agent field cannot replace the documented prompt
        {
          content: hooksJson({
            Stop: [{ hooks: [{ type: 'agent', agent: 'my-agent' }] }],
          }),
          filePath: '/test/hooks.json',
          errors: [{ message: 'must have "prompt" field' }],
        },

        // Mutual exclusivity: command + prompt
        {
          content: hooksJson({
            PreToolUse: [{ hooks: [{ type: 'command', command: 'npm test', prompt: 'extra' }] }],
          }),
          filePath: '/test/hooks.json',
          errors: [{ message: 'cannot have multiple handler fields' }],
        },

        // Invalid timeout: zero
        {
          content: hooksJson({
            PreToolUse: [{ hooks: [{ type: 'command', command: 'npm test', timeout: 0 }] }],
          }),
          filePath: '/test/hooks.json',
          errors: [{ message: 'Invalid timeout' }],
        },

        // Invalid timeout: negative
        {
          content: hooksJson({
            PreToolUse: [{ hooks: [{ type: 'command', command: 'npm test', timeout: -100 }] }],
          }),
          filePath: '/test/hooks.json',
          errors: [{ message: 'Invalid timeout' }],
        },

        // Multiple validation errors
        {
          content: hooksJson({
            PreToolUse: [{ hooks: [{ type: 'invalid-type', command: 'test' }] }],
            PostToolUse: [{ hooks: [{ type: 'command' }] }],
          }),
          filePath: '/test/hooks.json',
          errors: [{ message: 'Invalid hook type' }, { message: 'must have "command" field' }],
        },
      ],
    });
  });
});

const codexFilePath = '/p/.codex/hooks.json';
const codexOne = (event: string, handler: Record<string, unknown>) =>
  JSON.stringify({ hooks: { [event]: [{ matcher: 'Bash', hooks: [handler] }] } });

describe('hooks-invalid-config for Codex', () => {
  it("accepts Codex's documented handlers", async () => {
    await ruleTester.run('hooks-invalid-config', rule, {
      valid: [
        {
          filePath: codexFilePath,
          content: JSON.stringify({
            description: 'Optional lifecycle hooks for this workspace.',
            hooks: {
              SessionStart: [
                {
                  matcher: 'startup|resume',
                  hooks: [
                    {
                      type: 'command',
                      command: 'python3 ~/.codex/hooks/session_start.py',
                      statusMessage: 'Loading session notes',
                      additionalContextLimit: 5000,
                    },
                  ],
                },
              ],
              SessionEnd: [{ hooks: [{ type: 'command', command: 'python3 end.py', timeout: 3 }] }],
              UserPromptSubmit: [
                {
                  hooks: [{ type: 'command', command: 'python3 p.py', additionalContextLimit: 0 }],
                },
              ],
              PostToolUse: [
                {
                  matcher: 'Write|Edit',
                  hooks: [
                    {
                      type: 'mcp_tool',
                      server: 'scanner',
                      tool: 'scan_patch',
                      input: { patch: '@@{tool_input.command}' },
                      timeout: 30,
                    },
                    { type: 'command', command: 'python3 post.py', async: true, timeout: 120 },
                  ],
                },
              ],
            },
          }).replace('@@', '$'),
        },
      ],
      invalid: [],
    });
  });

  it('reports each problem once', async () => {
    await ruleTester.run('hooks-invalid-config', rule, {
      valid: [],
      invalid: [
        {
          filePath: codexFilePath,
          content: codexOne('PreToolUse', { type: 'http', url: 'https://example.com' }),
          errors: [{ message: 'Invalid hook type for Codex: http' }],
        },
        {
          filePath: codexFilePath,
          content: codexOne('PreToolUse', { type: 'prompt', prompt: 'Is this safe?' }),
          errors: [{ message: 'Codex skips "prompt" hooks' }],
        },
        {
          filePath: codexFilePath,
          content: codexOne('PostToolUse', { type: 'mcp_tool', server: 'scanner' }),
          errors: [{ message: 'PostToolUse[0].hooks[0].tool:' }],
        },
        {
          filePath: codexFilePath,
          content: codexOne('PreToolUse', { type: 'command' }),
          errors: [{ message: 'PreToolUse[0].hooks[0].command:' }],
        },
        {
          filePath: codexFilePath,
          content: codexOne('PreToolUse', {
            type: 'command',
            command: 'x',
            additionalContextLimit: '5000',
          }),
          errors: [{ message: 'additionalContextLimit:' }],
        },
        {
          filePath: codexFilePath,
          content: codexOne('SessionEnd', { type: 'command', command: 'x', timeout: 5 }),
          errors: [{ message: 'SessionEnd hooks allow at most 3 seconds (found 5)' }],
        },
        {
          filePath: codexFilePath,
          content: codexOne('SessionEnd', { type: 'mcp_tool', server: 's', tool: 't' }),
          errors: [{ message: "SessionEnd doesn't support mcp_tool hooks" }],
        },
        {
          filePath: codexFilePath,
          content: JSON.stringify({ hooks: { PreToolUse: { hooks: [] } } }),
          errors: [{ message: 'PreToolUse: must be a list of matcher groups' }],
        },
        {
          filePath: codexFilePath,
          content: JSON.stringify({ PreToolUse: [] }),
          errors: [{ message: 'needs a "hooks" object keyed by event' }],
        },
      ],
    });
  });
});
