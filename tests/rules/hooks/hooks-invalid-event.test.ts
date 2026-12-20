/**
 * Tests for hooks-invalid-event rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/hooks/hooks-invalid-event';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const ruleTester = new ClaudeLintRuleTester();

/** Helper to create hooks.json content in object-keyed format */
function hooksJson(hooks: Record<string, unknown>): string {
  return JSON.stringify({ hooks });
}

describe('hooks-invalid-event', () => {
  it('should pass validation tests', async () => {
    await ruleTester.run('hooks-invalid-event', rule, {
      valid: [
        // Valid PreToolUse event
        {
          content: hooksJson({
            PreToolUse: [{ hooks: [{ type: 'command', command: 'npm test' }] }],
          }),
          filePath: '/test/hooks.json',
        },

        // Valid PostToolUse event
        {
          content: hooksJson({
            PostToolUse: [{ hooks: [{ type: 'command', command: 'echo "Done"' }] }],
          }),
          filePath: '/test/hooks.json',
        },

        {
          content: hooksJson({
            Interrupt: [{ matcher: 'user', hooks: [{ type: 'command', command: 'echo stop' }] }],
          }),
          filePath: '/test/.claude/settings.json',
        },

        // Valid SessionStart event
        {
          content: hooksJson({
            SessionStart: [{ hooks: [{ type: 'command', command: 'npm run build' }] }],
          }),
          filePath: '/test/hooks.json',
        },

        // No hooks object
        {
          content: JSON.stringify({}),
          filePath: '/test/hooks.json',
        },

        // Empty hooks object
        {
          content: hooksJson({}),
          filePath: '/test/hooks.json',
        },
      ],

      invalid: [
        // Invalid event name
        {
          content: hooksJson({
            'before-commit': [{ hooks: [{ type: 'command', command: 'npm test' }] }],
          }),
          filePath: '/test/hooks.json',
          errors: [{ message: 'Unknown hook event' }],
        },

        {
          content: hooksJson({ Interrupted: [] }),
          filePath: '/test/.claude/settings.json',
          errors: [{ message: 'Unknown hook event' }],
        },

        // Typo in event name
        {
          content: hooksJson({
            'pre-comit': [{ hooks: [{ type: 'command', command: 'npm test' }] }],
          }),
          filePath: '/test/hooks.json',
          errors: [{ message: 'Unknown hook event' }],
        },

        // Custom event name
        {
          content: hooksJson({
            'my-custom-event': [{ hooks: [{ type: 'command', command: 'echo "test"' }] }],
          }),
          filePath: '/test/hooks.json',
          errors: [{ message: 'Unknown hook event' }],
        },

        // Multiple invalid events
        {
          content: hooksJson({
            'invalid-event-1': [{ hooks: [{ type: 'command', command: 'test1' }] }],
            'invalid-event-2': [{ hooks: [{ type: 'command', command: 'test2' }] }],
          }),
          filePath: '/test/hooks.json',
          errors: [{ message: 'Unknown hook event' }, { message: 'Unknown hook event' }],
        },
      ],
    });
  });
});

const codexHandler = { hooks: [{ type: 'command', command: 'echo hi' }] };
const codexHooksJson = (...events: string[]) =>
  JSON.stringify({ hooks: Object.fromEntries(events.map((event) => [event, [codexHandler]])) });

describe('hooks-invalid-event for Codex', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'claudelint-codex-events-'));
    mkdirSync(join(root, 'hooks'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it("checks .codex/hooks.json against Codex's events", async () => {
    await ruleTester.run('hooks-invalid-event', rule, {
      valid: [
        {
          filePath: '/p/.codex/hooks.json',
          content: codexHooksJson(
            'PreModelRequest',
            'PostModelRequest',
            'Interrupt',
            'PermissionRequest'
          ),
        },
      ],
      invalid: [
        {
          filePath: '/p/.codex/hooks.json',
          content: codexHooksJson('Notification'),
          errors: [{ message: 'Unknown hook event for Codex: Notification' }],
        },
      ],
    });
  });

  it("keeps Claude Code's events for its own hooks files", async () => {
    await ruleTester.run('hooks-invalid-event', rule, {
      valid: [{ filePath: '/p/hooks/hooks.json', content: codexHooksJson('Notification') }],
      invalid: [
        {
          filePath: '/p/hooks/hooks.json',
          content: codexHooksJson('PreModelRequest'),
          errors: [{ message: 'Unknown hook event: PreModelRequest' }],
        },
      ],
    });
  });

  it("accepts either agent's events in a hooks file both plugins share", async () => {
    mkdirSync(join(root, '.claude-plugin'));
    mkdirSync(join(root, '.codex-plugin'));
    writeFileSync(join(root, '.claude-plugin', 'plugin.json'), '{"name":"p"}');
    writeFileSync(join(root, '.codex-plugin', 'plugin.json'), '{"name":"p"}');
    const filePath = join(root, 'hooks', 'hooks.json');
    await ruleTester.run('hooks-invalid-event', rule, {
      valid: [{ filePath, content: codexHooksJson('Notification', 'PreModelRequest') }],
      invalid: [
        {
          filePath,
          content: codexHooksJson('BeforeToolUse'),
          errors: [{ message: 'Unknown hook event for Claude Code and Codex: BeforeToolUse' }],
        },
      ],
    });
  });
});
