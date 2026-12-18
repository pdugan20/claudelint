/**
 * Rule: hooks-missing-script
 *
 * Errors when hook references a script file that doesn't exist.
 */

import { Rule } from '../../types/rule';
import { fileExists } from '../../utils/filesystem/files';
import { containsEnvVar } from '../../utils/patterns';
import { basename, dirname, join, resolve } from 'path';
import { isObject } from '../../utils/type-guards';
import {
  hookFilePluginRoot,
  hookFileProjectRoot,
  hookFileReaders,
} from '../../utils/formats/hook-readers';

/** A path after Codex's plugin root variables, or the Claude-compatible ones it also sets. */
const PLUGIN_ROOT_PATH =
  /\$(?:\{(?:CLAUDE_)?PLUGIN_ROOT\}|(?:CLAUDE_)?PLUGIN_ROOT\b)(\/[^\s"'`;|&)<>$]+)/g;
/** A path after the git-root substitution Codex's docs recommend for project hooks. */
const GIT_ROOT_PATH = /\$\(git rev-parse --show-toplevel\)(\/[^\s"'`;|&)<>$]+)/g;

/**
 * Validates hook script file existence
 */
export const rule: Rule = {
  meta: {
    id: 'hooks-missing-script',
    name: 'Hooks Missing Script',
    description: 'Hook scripts must reference existing files',
    category: 'Hooks',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/hooks/hooks-missing-script',
    docs: {
      recommended: true,
      summary: 'Errors when a hook command references a script file that does not exist.',
      rationale:
        'A missing script causes the hook to fail at runtime, breaking the automation workflow.',
      details:
        'This rule checks that hook commands pointing to relative script paths (starting with ./ or ../) ' +
        'reference files that actually exist on disk. In project `.claude/settings.json` and ' +
        '`.claude/settings.local.json`, paths are checked relative to the project root; ' +
        'in other hook configuration files, paths are checked relative to the configuration directory. ' +
        'This is a static check: it cannot account for working-directory changes during a session. ' +
        'It skips validation for inline shell commands ' +
        '(containing spaces or shell operators), commands with variable expansions, and absolute paths ' +
        'or commands expected to be in PATH. A missing script will cause the hook to fail at runtime, ' +
        'breaking the intended automation workflow. In files Codex reads, the rule also checks ' +
        'the script a command runs when its path starts with `${PLUGIN_ROOT}` (or ' +
        '`${CLAUDE_PLUGIN_ROOT}`), against the plugin root, or with ' +
        '`$(git rev-parse --show-toplevel)`, against the repository root. Only the first such ' +
        'path before a redirection or pipe is checked, since later paths can be outputs. Relative ' +
        'paths in Codex hooks are not checked, because Codex runs hooks from the session folder.',
      examples: {
        incorrect: [
          {
            description: 'Hook referencing a script that does not exist',
            code: '{\n  "hooks": {\n    "PreToolUse": [\n      {\n        "matcher": "*",\n        "hooks": [{ "type": "command", "command": "./scripts/missing.sh" }]\n      }\n    ]\n  }\n}',
            language: 'json',
          },
        ],
        correct: [
          {
            description: 'Hook referencing an existing script file',
            code: '{\n  "hooks": {\n    "PreToolUse": [\n      {\n        "matcher": "*",\n        "hooks": [{ "type": "command", "command": "./scripts/lint.sh" }]\n      }\n    ]\n  }\n}',
            language: 'json',
          },
        ],
      },
      howToFix:
        'Verify the script path is correct and the file exists. Create the missing script file if ' +
        'needed, or update the command to point to the correct location.',
      relatedRules: ['hooks-invalid-event'],
    },
  },

  validate: async (context) => {
    const { filePath, fileContent } = context;

    // Parse JSON
    let config: Record<string, unknown>;
    try {
      config = JSON.parse(fileContent) as Record<string, unknown>;
    } catch {
      // JSON parse errors are handled by schema validation
      return;
    }

    // Navigate object-keyed format: hooks -> event -> matcher groups -> hook handlers
    if (isObject(config) && isObject(config.hooks)) {
      const readers = hookFileReaders(filePath);
      const hooksObj = config.hooks;
      for (const matcherGroups of Object.values(hooksObj)) {
        if (!Array.isArray(matcherGroups)) continue;
        for (const matcherGroup of matcherGroups) {
          if (!isObject(matcherGroup)) continue;
          const handlers = matcherGroup.hooks;
          if (!Array.isArray(handlers)) continue;
          for (const hook of handlers) {
            if (!isObject(hook)) continue;
            if (hook.type === 'command' && typeof hook.command === 'string') {
              if (readers.includes('claude-code')) {
                await validateCommandScript(context, filePath, hook.command);
              }
              if (readers.includes('codex')) {
                await validateCodexCommandScripts(context, filePath, hook.command);
              }
            }
          }
        }
      }
    }
  },
};

async function validateCommandScript(
  context: Parameters<Rule['validate']>[0],
  filePath: string,
  command: string
): Promise<void> {
  // Skip validation for inline commands (contain spaces or shell operators)
  if (
    command.includes(' ') ||
    command.includes('&&') ||
    command.includes('||') ||
    command.includes('|')
  ) {
    return;
  }

  // Skip validation for commands with env var placeholders (resolved at runtime)
  if (containsEnvVar(command)) {
    return;
  }

  // Check if it's a relative path script
  if (command.startsWith('./') || command.startsWith('../')) {
    const configDir = dirname(filePath);
    const isProjectSettings =
      basename(configDir) === '.claude' &&
      ['settings.json', 'settings.local.json'].includes(basename(filePath));
    const baseDir = isProjectSettings ? dirname(configDir) : configDir;
    const scriptPath = resolve(join(baseDir, command));

    context.dependsOn?.(scriptPath);
    const exists = await fileExists(scriptPath);
    if (!exists) {
      context.report({
        message: `Hook script not found: ${command}`,
      });
    }
  }

  // For absolute paths or commands in PATH, we can't reliably check without executing
  // So we skip validation for those
}

/**
 * Check the script a command hook in a Codex hooks file runs, when its path is under the
 * plugin root or the repository root.
 */
async function validateCodexCommandScripts(
  context: Parameters<Rule['validate']>[0],
  filePath: string,
  command: string
): Promise<void> {
  // Only the script the command runs is checked: the first rooted path before any
  // redirection, pipe or command separator. Later paths can be outputs the hook creates.
  const head = command.slice(0, firstOperator(command));
  const candidates: Array<{ index: number; shown: string; path: string }> = [];
  const pluginRoot = hookFilePluginRoot(filePath);
  // A plugin's hooks run from the consuming project's session, so its git root is unknown.
  const projectRoot = pluginRoot ? undefined : hookFileProjectRoot(filePath);
  for (const [regex, root] of [
    [PLUGIN_ROOT_PATH, pluginRoot],
    [GIT_ROOT_PATH, projectRoot],
  ] as const) {
    if (!root) continue;
    for (const match of head.matchAll(regex)) {
      const path = fullPath(command, match);
      if (path) {
        candidates.push({
          index: match.index ?? 0,
          shown: match[0].replace(match[1], path),
          path: join(root, path),
        });
      }
      break;
    }
  }
  candidates.sort((a, b) => a.index - b.index);
  const script = candidates[0];
  if (script) {
    context.dependsOn?.(script.path);
  }
  if (script && !(await fileExists(script.path))) {
    context.report({ message: `Hook script not found: ${script.shown}` });
  }
}

/** The index of the first redirection, pipe or separator outside quotes, or the length. */
function firstOperator(command: string): number {
  let quote: string | undefined;
  for (let i = 0; i < command.length; i++) {
    const char = command[i];
    if (quote) {
      if (char === quote) quote = undefined;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if ('<>|;&'.includes(char)) {
      return i;
    }
  }
  return command.length;
}

/**
 * The script path a match captured. Inside quotes the path runs to the closing quote, so a
 * path with spaces stays whole. Undefined when the quoted path holds another variable,
 * which only the shell can resolve.
 */
function fullPath(command: string, match: RegExpMatchArray): string | undefined {
  const start = (match.index ?? 0) + match[0].length - match[1].length;
  const quote = command[(match.index ?? 0) - 1];
  // Read the whole shell word: to the closing quote, or to the next space or shell operator.
  let end: number;
  if (quote === '"' || quote === "'") {
    end = command.indexOf(quote, start);
  } else {
    const rest = command.slice(start).search(/[\s;|&)<>"'`]/);
    end = rest === -1 ? -1 : start + rest;
  }
  const path = command.slice(start, end === -1 ? undefined : end);
  return containsEnvVar(path) ? undefined : path;
}
