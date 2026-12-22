/**
 * Rule: hooks-invalid-event
 *
 * Warns when hooks configuration uses unknown or invalid event names.
 */

import { Rule } from '../../types/rule';
import { VALID_HOOK_EVENTS } from '../../schemas/constants';
import { CODEX_HOOK_EVENTS } from '../../schemas/codex-hooks.schema';
import { hookFileReaders } from '../../utils/formats/hook-readers';
import type { TargetAgent } from '../../utils/config/types';

const EVENTS: Record<TargetAgent, readonly string[]> = {
  'claude-code': VALID_HOOK_EVENTS,
  codex: CODEX_HOOK_EVENTS,
};

const AGENT_NAMES: Record<TargetAgent, string> = { 'claude-code': 'Claude Code', codex: 'Codex' };

/**
 * Validates hook event names
 */
export const rule: Rule = {
  meta: {
    id: 'hooks-invalid-event',
    name: 'Hooks Invalid Event',
    description: 'Hook event names must match events the agent supports',
    category: 'Hooks',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/hooks/hooks-invalid-event',
    docs: {
      recommended: true,
      summary: 'Warns when a hook configuration uses an unknown or invalid event name.',
      rationale:
        'Unrecognized event names mean the hook will never fire, silently failing to provide the intended automation.',
      details:
        'A misspelled event never triggers its hook.\n\n' +
        '**Claude Code** — Settings files use [Claude Code ' +
        'events](https://claudelint.com/api/schemas#hook-events), including `Interrupt` when ' +
        'an interruption ends the main turn.\n\n' +
        '**Codex** — Codex-only files use [Codex ' +
        'events](https://learn.chatgpt.com/docs/hooks#hooks).\n\n' +
        'A plugin with both manifests can use events supported by either agent in its shared ' +
        '`hooks/hooks.json`.',
      examples: {
        incorrect: [
          {
            description: 'Hook using a misspelled event name',
            code: '{\n  "hooks": {\n    "BeforeToolUse": [\n      { "matcher": "*", "hooks": [{ "type": "command", "command": "./lint.sh" }] }\n    ]\n  }\n}',
            language: 'json',
          },
        ],
        correct: [
          {
            description: 'Hook using a valid event name',
            code: '{\n  "hooks": {\n    "PreToolUse": [\n      { "matcher": "*", "hooks": [{ "type": "command", "command": "./lint.sh" }] }\n    ]\n  }\n}',
            language: 'json',
          },
        ],
      },
      howToFix:
        'Check spelling and capitalization against the event list for the agent that reads the ' +
        'file.',
      relatedRules: ['hooks-missing-script'],
    },
  },

  validate: (context) => {
    const { filePath, fileContent } = context;

    // Parse JSON
    let config: Record<string, unknown>;
    try {
      config = JSON.parse(fileContent) as Record<string, unknown>;
    } catch {
      // JSON parse errors are handled by schema validation
      return;
    }

    // In object-keyed format, event names are the keys of the hooks object
    if (config.hooks && typeof config.hooks === 'object' && !Array.isArray(config.hooks)) {
      const readers = hookFileReaders(filePath);
      const valid = new Set(readers.flatMap((agent) => EVENTS[agent]));
      const forWhom =
        readers.length === 1 && readers[0] === 'codex'
          ? ' for Codex'
          : readers.length > 1
            ? ` for ${readers.map((agent) => AGENT_NAMES[agent]).join(' and ')}`
            : '';
      for (const eventName of Object.keys(config.hooks)) {
        if (!valid.has(eventName)) {
          context.report({
            message: `Unknown hook event${forWhom}: ${eventName}`,
          });
        }
      }
    }
  },
};
