/**
 * Tests for hooks-missing-script rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/hooks/hooks-missing-script';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const ruleTester = new ClaudeLintRuleTester();

/** Helper to create hooks.json content in object-keyed format */
function hooksJson(hooks: Record<string, unknown>): string {
  return JSON.stringify({ hooks });
}

describe('hooks-missing-script', () => {
  it('should pass validation tests', async () => {
    await ruleTester.run('hooks-missing-script', rule, {
      valid: [
        // Hook with inline command (skipped validation)
        {
          content: hooksJson({
            PreToolUse: [{ hooks: [{ type: 'command', command: 'npm test && npm run lint' }] }],
          }),
          filePath: '/test/hooks.json',
        },

        // Hook with command containing variables
        {
          content: hooksJson({
            SessionStart: [{ hooks: [{ type: 'command', command: '${SCRIPT_DIR}/test.sh' }] }],
          }),
          filePath: '/test/hooks.json',
        },

        // Hook with absolute path command (can't validate)
        {
          content: hooksJson({
            PostToolUse: [
              { hooks: [{ type: 'command', command: '/usr/local/bin/custom-script' }] },
            ],
          }),
          filePath: '/test/hooks.json',
        },

        // Hook with prompt type (no command field)
        {
          content: hooksJson({
            PermissionRequest: [{ hooks: [{ type: 'prompt', prompt: 'Are you sure?' }] }],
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
        // Note: This rule requires filesystem access to check if relative path
        // scripts exist. Invalid cases would require creating test directories
        // with hooks.json files that reference non-existent scripts, which is
        // beyond the scope of simple content-based testing.
      ],
    });
  });
});

const codexCommand = (cmd: string) =>
  JSON.stringify({ hooks: { PreToolUse: [{ hooks: [{ type: 'command', command: cmd }] }] } });

describe('hooks-missing-script for Codex', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'claudelint-codex-scripts-'));
    for (const dir of ['.git', '.codex/hooks', 'scripts', 'plugin/.codex-plugin', 'plugin/hooks']) {
      mkdirSync(join(root, dir), { recursive: true });
    }
    writeFileSync(join(root, '.codex', 'hooks', 'policy.py'), '');
    writeFileSync(join(root, 'scripts', 'check.sh'), '');
    writeFileSync(join(root, 'plugin', '.codex-plugin', 'plugin.json'), '{"name":"p"}');
    writeFileSync(join(root, 'plugin', 'hooks', 'session_start.py'), '');
    writeFileSync(join(root, 'plugin', 'hooks', 'my script.py'), '');
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('checks git-root paths and relative scripts in .codex/hooks.json', async () => {
    const filePath = join(root, '.codex', 'hooks.json');
    await ruleTester.run('hooks-missing-script', rule, {
      valid: [
        {
          filePath,
          content: codexCommand(
            '/usr/bin/python3 "$(git rev-parse --show-toplevel)/.codex/hooks/policy.py"'
          ),
        },
        { filePath, content: codexCommand('./scripts/check.sh') },
        // The shell expands the variable, so the path can't be checked.
        { filePath, content: codexCommand('./scripts/$' + '{HOOK_NAME}.sh') },
        // Codex runs hooks from the session folder, which a linter can't know.
        { filePath, content: codexCommand('./scripts/missing.sh') },
        { filePath, content: codexCommand('python3 ~/.codex/hooks/anything.py') },
      ],
      invalid: [
        {
          filePath,
          content: codexCommand(
            '/usr/bin/python3 "$(git rev-parse --show-toplevel)/.codex/hooks/missing.py"'
          ),
          errors: [
            {
              message:
                'Hook script not found: $(git rev-parse --show-toplevel)/.codex/hooks/missing.py',
            },
          ],
        },
      ],
    });
  });

  it('checks plugin-root paths in a Codex plugin hooks file', async () => {
    const filePath = join(root, 'plugin', 'hooks', 'hooks.json');
    await ruleTester.run('hooks-missing-script', rule, {
      valid: [
        { filePath, content: codexCommand('python3 $' + '{PLUGIN_ROOT}/hooks/session_start.py') },
        // Only the shell can expand a second variable in the path.
        {
          filePath,
          content: codexCommand('python3 $' + '{PLUGIN_ROOT}/hooks/check-$' + '{HOOK}.py'),
        },
        // A quoted path with a space stays whole.
        { filePath, content: codexCommand('python3 "$' + '{PLUGIN_ROOT}/hooks/my script.py"') },
        // A plugin hook's git root is the consuming project's, which isn't known here.
        {
          filePath,
          content: codexCommand('python3 "$(git rev-parse --show-toplevel)/scripts/consumer.py"'),
        },
        // An output file the hook creates isn't a script.
        {
          filePath,
          content: codexCommand(
            'python3 "$' + '{PLUGIN_ROOT}/hooks/session_start.py" > "$' + '{PLUGIN_ROOT}/out.json"'
          ),
        },
        {
          filePath,
          content: codexCommand('python3 $' + '{CLAUDE_PLUGIN_ROOT}/hooks/session_start.py'),
        },
      ],
      invalid: [
        {
          filePath,
          content: codexCommand('python3 $' + '{PLUGIN_ROOT}/hooks/missing.py'),
          errors: [{ message: 'Hook script not found: $' + '{PLUGIN_ROOT}/hooks/missing.py' }],
        },
        {
          filePath,
          content: codexCommand('python3 "$' + '{PLUGIN_ROOT}/hooks/no such.py"'),
          errors: [{ message: 'Hook script not found: $' + '{PLUGIN_ROOT}/hooks/no such.py' }],
        },
      ],
    });
  });
});
