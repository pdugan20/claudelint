/**
 * Rule: hooks-pre-skill-shell-command-unsupported-type
 *
 * Flags prompt and agent hooks on the PreSkillShellCommand event. Claude Code can't run them
 * there, and blocks every injected command the hook matches.
 * Authority: docs-baseline/hooks.md, PreSkillShellCommand ("If you configure a prompt or
 * agent hook on this event, Claude Code can't run it and blocks each command the hook matches.")
 */

import { Rule } from '../../types/rule';
import { safeParseJSON } from '../../utils/formats/json';
import { isObject } from '../../utils/type-guards';
import { hookFileReaders } from '../../utils/formats/hook-readers';

/** Hook types Claude Code can't run on PreSkillShellCommand */
const UNSUPPORTED_TYPES = ['prompt', 'agent'];

/**
 * Reports prompt and agent handlers configured for PreSkillShellCommand
 */
export const rule: Rule = {
  meta: {
    id: 'hooks-pre-skill-shell-command-unsupported-type',
    name: 'Hooks PreSkillShellCommand Unsupported Type',
    description: 'PreSkillShellCommand hooks must be command, http, or mcp_tool hooks',
    category: 'Hooks',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.12.0',
    docUrl: 'https://claudelint.com/rules/hooks/hooks-pre-skill-shell-command-unsupported-type',
    docs: {
      recommended: true,
      summary:
        'Errors when a PreSkillShellCommand hook uses the prompt or agent type, which Claude Code cannot run on that event.',
      rationale:
        'Claude Code cannot run a prompt or agent hook on PreSkillShellCommand, so it blocks every ' +
        'injected skill command the hook matches and skills that load dynamic context stop working.',
      details:
        'The `PreSkillShellCommand` event runs before each shell command a skill ' +
        '[injects while it loads](https://code.claude.com/docs/en/skills#inject-dynamic-context). ' +
        'Only `command`, `http`, and `mcp_tool` hooks can run on this event. ' +
        'This rule checks the hooks in `hooks/hooks.json`, ' +
        '`.claude/settings.json`, and `.claude/settings.local.json` and reports each `prompt` or ' +
        '`agent` handler under `PreSkillShellCommand`.',
      examples: {
        incorrect: [
          {
            description: 'A prompt hook on PreSkillShellCommand',
            code:
              '{\n' +
              '  "hooks": {\n' +
              '    "PreSkillShellCommand": [\n' +
              '      {\n' +
              '        "matcher": "Bash|PowerShell",\n' +
              '        "hooks": [{ "type": "prompt", "prompt": "Is this command safe?" }]\n' +
              '      }\n' +
              '    ]\n' +
              '  }\n' +
              '}',
            language: 'json',
          },
        ],
        correct: [
          {
            description: 'A command hook that blocks the command when the hook fails',
            code:
              '{\n' +
              '  "hooks": {\n' +
              '    "PreSkillShellCommand": [\n' +
              '      {\n' +
              '        "matcher": "Bash|PowerShell",\n' +
              '        "hooks": [\n' +
              '          {\n' +
              '            "type": "command",\n' +
              '            "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/block-rm.sh",\n' +
              '            "args": [],\n' +
              '            "onFailure": "block"\n' +
              '          }\n' +
              '        ]\n' +
              '      }\n' +
              '    ]\n' +
              '  }\n' +
              '}',
            language: 'json',
          },
        ],
      },
      howToFix:
        'Use a `command`, `http`, or `mcp_tool` hook for `PreSkillShellCommand`. To review commands ' +
        'with a model, run the prompt from a `command` hook script instead.',
      relatedRules: ['hooks-invalid-event', 'hooks-invalid-config'],
    },
  },

  validate: (context) => {
    // PreSkillShellCommand is a Claude Code event. In a file only Codex reads,
    // hooks-invalid-event reports it as unknown.
    if (!hookFileReaders(context.filePath).includes('claude-code')) return;
    const config = safeParseJSON(context.fileContent);
    if (!isObject(config) || !isObject(config.hooks)) return;

    const matchers = config.hooks.PreSkillShellCommand;
    if (!Array.isArray(matchers)) return;

    for (const matcher of matchers) {
      if (!isObject(matcher) || !Array.isArray(matcher.hooks)) continue;
      for (const handler of matcher.hooks) {
        if (isObject(handler) && UNSUPPORTED_TYPES.includes(handler.type as string)) {
          context.report({
            message: `PreSkillShellCommand cannot run "${String(handler.type)}" hooks and blocks every matched command`,
          });
        }
      }
    }
  },
};
