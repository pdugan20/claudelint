/**
 * Rule: hooks-invalid-config
 *
 * Validates hook configuration structure and requirements.
 */

import { Rule } from '../../types/rule';
import { VALID_HOOK_TYPES } from '../../schemas/constants';
import { isObject } from '../../utils/type-guards';
import {
  CODEX_HOOK_TYPES,
  CODEX_SHORT_TIMEOUT_EVENTS,
  CODEX_SKIPPED_HOOK_TYPES,
  CodexHookHandlerSchema,
} from '../../schemas/codex-hooks.schema';
import { hookFileReaders } from '../../utils/formats/hook-readers';

/**
 * Validates hook configuration structure
 */
export const rule: Rule = {
  meta: {
    id: 'hooks-invalid-config',
    name: 'Hooks Invalid Config',
    description: 'Hook handlers must match the format their agent supports',
    category: 'Hooks',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/hooks/hooks-invalid-config',
    docs: {
      recommended: true,
      summary: 'Validates hook configuration structure and required fields.',
      rationale:
        'Malformed hook configs cause runtime errors when Claude Code tries to execute them.',
      details:
        'Each event needs a list of matcher groups. Timeouts must be positive.\n\n' +
        '**Claude Code** — Use at most one of `command`, `url` or `prompt` per handler. Both ' +
        '`prompt` and `agent` hooks use `prompt`. Shared plugin files follow these checks.\n\n' +
        '**Codex** — Codex-only files support `command` and `mcp_tool`. Command hooks for ' +
        '`SessionEnd` and `Interrupt` allow at most three seconds. `SessionEnd` excludes ' +
        '`mcp_tool`.',
      examples: {
        incorrect: [
          {
            description: 'Claude Code command with a second handler field',
            code: '{\n  "hooks": {\n    "PreToolUse": [{\n      "hooks": [{"type": "command", "command": "echo check", "prompt": "Review"}]\n    }]\n  }\n}',
            language: 'json',
          },
          {
            description: 'Codex skips prompt handlers in `.codex/hooks.json`',
            code: '{\n  "hooks": {\n    "PreToolUse": [{\n      "hooks": [{"type": "prompt", "prompt": "Review"}]\n    }]\n  }\n}',
            language: 'json',
          },
        ],
        correct: [
          {
            description: 'Claude Code command with a single handler field',
            code: '{\n  "hooks": {\n    "PreToolUse": [{\n      "hooks": [{"type": "command", "command": "echo check"}]\n    }]\n  }\n}',
            language: 'json',
          },
          {
            description: 'Codex command handler in `.codex/hooks.json`',
            code: '{\n  "hooks": {\n    "PreToolUse": [{\n      "hooks": [{"type": "command", "command": "echo check"}]\n    }]\n  }\n}',
            language: 'json',
          },
        ],
      },
      howToFix:
        'Supply the fields for the handler type. Use `command` for a command hook, `url` for ' +
        'HTTP, and both `server` and `tool` for a Codex MCP hook.',
      relatedRules: ['agent-hooks-invalid-schema', 'agent-hooks'],
    },
  },

  validate: (context) => {
    const { fileContent } = context;

    // Parse JSON
    let config: Record<string, unknown>;
    try {
      config = JSON.parse(fileContent) as Record<string, unknown>;
    } catch {
      // JSON parse errors are handled by schema validation
      return;
    }

    // Validate each hook in the object-keyed format
    if (!hookFileReaders(context.filePath).includes('claude-code')) {
      validateCodexConfig(context, config);
      return;
    }
    if (isObject(config) && isObject(config.hooks)) {
      const hooksObj = config.hooks;
      for (const matcherGroups of Object.values(hooksObj)) {
        if (!Array.isArray(matcherGroups)) continue;
        for (const matcherGroup of matcherGroups) {
          if (!isObject(matcherGroup)) continue;
          const handlers = matcherGroup.hooks;
          if (!Array.isArray(handlers)) continue;
          for (const hook of handlers) {
            if (!isObject(hook)) continue;
            validateHookHandler(context, hook);
          }
        }
      }
    }
  },
};

function validateHookHandler(
  context: Parameters<Rule['validate']>[0],
  hook: Record<string, unknown>
): void {
  // Validate hook type
  if (!(VALID_HOOK_TYPES as readonly string[]).includes(hook.type as string)) {
    context.report({
      message: `Invalid hook type: ${String(hook.type)}`,
    });
  }

  // Validate hook has required field for its type
  if (hook.type === 'command' && !hook.command) {
    context.report({
      message: 'Hook with type "command" must have "command" field',
    });
  }

  if (hook.type === 'prompt' && !hook.prompt) {
    context.report({
      message: 'Hook with type "prompt" must have "prompt" field',
    });
  }

  if (hook.type === 'http' && !hook.url) {
    context.report({
      message: 'Hook with type "http" must have "url" field',
    });
  }

  // docs-baseline/hooks.md, "Prompt and agent hook fields": `prompt` is required
  // for both types. An `agent` field is not a substitute for the prompt.
  if (hook.type === 'agent' && !hook.prompt) {
    context.report({
      message: 'Hook with type "agent" must have "prompt" field',
    });
  }

  // Validate mutual exclusivity of handler fields
  const fieldCount = [hook.command, hook.url, hook.prompt].filter(Boolean).length;
  if (fieldCount > 1) {
    context.report({
      message: 'Hook cannot have multiple handler fields (command, url, prompt)',
    });
  }

  // Validate timeout if present
  if (hook.timeout !== undefined && typeof hook.timeout === 'number' && hook.timeout <= 0) {
    context.report({
      message: `Invalid timeout: ${hook.timeout}`,
    });
  }
}

type RuleContext = Parameters<Rule['validate']>[0];

/**
 * Check a hooks file only Codex reads against Codex's hook format.
 * Source: https://learn.chatgpt.com/docs/hooks ("Config shape", "MCP tool hooks").
 */
function validateCodexConfig(context: RuleContext, config: unknown): void {
  if (!isObject(config) || !isObject(config.hooks)) {
    context.report({ message: 'A Codex hooks file needs a "hooks" object keyed by event' });
    return;
  }
  for (const [event, groups] of Object.entries(config.hooks)) {
    if (!Array.isArray(groups)) {
      context.report({ message: `${event}: must be a list of matcher groups` });
      continue;
    }
    groups.forEach((group, g) => {
      const where = `${event}[${g}]`;
      if (!isObject(group)) {
        context.report({ message: `${where}: must be an object` });
        return;
      }
      if (group.matcher !== undefined && typeof group.matcher !== 'string') {
        context.report({ message: `${where}.matcher: must be a string` });
      }
      if (!Array.isArray(group.hooks)) {
        context.report({ message: `${where}.hooks: must be a list of hook handlers` });
        return;
      }
      group.hooks.forEach((handler, h) => {
        validateCodexHandler(context, event, `${where}.hooks[${h}]`, handler);
      });
    });
  }
}

function validateCodexHandler(
  context: RuleContext,
  event: string,
  where: string,
  handler: unknown
): void {
  if (!isObject(handler)) {
    context.report({ message: `${where}: must be an object` });
    return;
  }
  const type = handler.type;
  if ((CODEX_SKIPPED_HOOK_TYPES as readonly unknown[]).includes(type)) {
    context.report({
      message: `${where}: Codex skips "${String(type)}" hooks. Use a command or mcp_tool hook`,
    });
    return;
  }
  if (!(CODEX_HOOK_TYPES as readonly unknown[]).includes(type)) {
    context.report({ message: `Invalid hook type for Codex: ${String(type)}` });
    return;
  }
  const result = CodexHookHandlerSchema.safeParse(handler);
  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path.length > 0 ? `.${issue.path.join('.')}` : '';
      context.report({ message: `${where}${field}: ${issue.message}` });
    }
    return;
  }
  const short = (CODEX_SHORT_TIMEOUT_EVENTS as readonly string[]).includes(event);
  if (type === 'mcp_tool' && event === 'SessionEnd') {
    context.report({ message: `${where}: SessionEnd doesn't support mcp_tool hooks` });
  }
  if (short && type === 'command' && typeof handler.timeout === 'number' && handler.timeout > 3) {
    context.report({
      message: `${where}.timeout: ${event} hooks allow at most 3 seconds (found ${handler.timeout})`,
    });
  }
}
