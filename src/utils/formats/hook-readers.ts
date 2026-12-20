/**
 * Which agents read a hooks file.
 *
 * Claude Code reads `hooks/hooks.json` in a Claude Code plugin and the hooks in its settings.
 * Codex reads `.codex/hooks.json`, the inline `[hooks]` tables in `.codex/config.toml`, a
 * plugin's default `hooks/hooks.json`, and the hooks files a plugin's Codex settings point to.
 * A plugin that ships both manifests shares `hooks/hooks.json` between the two agents.
 *
 * Sources: https://learn.chatgpt.com/docs/hooks ("Where Codex looks for hooks",
 * "Plugin-bundled hooks"), https://code.claude.com/docs/en/plugins-reference.
 */

import { existsSync, readFileSync } from 'fs';
import { trackInput } from '../filesystem/inputs';
import { dirname, join, resolve } from 'path';
import { parse as parseToml } from 'smol-toml';
import type { TargetAgent } from '../config/types';
import { isCodexConfigPath } from '../../schemas/codex-config.schema';
import { CODEX_HOOK_EVENTS } from '../../schemas/codex-hooks.schema';
import { codexPluginSettingsOf } from './plugin-manifest';

/** Whether a path is a project or user Codex hooks file (`.codex/hooks.json`). */
export function isCodexHooksPath(filePath: string): boolean {
  return /(^|[\\/])\.codex[\\/]hooks\.json$/.test(filePath);
}

/**
 * Keys of a config.toml `[hooks]` table that hold settings, not events. Codex records hook
 * trust under `hooks.state`, and `requirements.toml` sets the managed hook folders.
 */
const CODEX_HOOKS_TABLE_SETTINGS = new Set(['state', 'managed_dir', 'windows_managed_dir']);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A handler from TOML, with its `command_windows` spelling renamed to hooks.json's. */
function withJsonKeys(handler: unknown): unknown {
  if (!isPlainObject(handler) || !('command_windows' in handler)) {
    return handler;
  }
  const { command_windows: commandWindows, ...rest } = handler;
  return 'commandWindows' in rest ? rest : { ...rest, commandWindows };
}

/**
 * The inline hooks a Codex config.toml declares, as the equivalent hooks.json content, so
 * the Hooks rules can check them. Undefined when the file isn't valid TOML (the MCP validator
 * reports that) or declares no hook events.
 *
 * Source: https://learn.chatgpt.com/docs/hooks ("Config shape": "Equivalent inline TOML in
 * config.toml"), snapshotted in docs-baseline/codex-hooks.md.
 */
export function codexInlineHooksFile(content: string, strictSyntax = false): string | undefined {
  let config: unknown;
  try {
    config = parseToml(content);
  } catch (error) {
    if (strictSyntax) throw error;
    return undefined;
  }
  const table = isPlainObject(config) ? config['hooks'] : undefined;
  if (!isPlainObject(table)) {
    return undefined;
  }

  const hooks: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(table)) {
    if (CODEX_HOOKS_TABLE_SETTINGS.has(key)) continue;
    // Events are arrays of tables. A table under another name is a setting claudelint
    // doesn't know, so it's left alone. A known event that isn't an array is still checked.
    if (!Array.isArray(value) && !(CODEX_HOOK_EVENTS as readonly string[]).includes(key)) {
      continue;
    }
    hooks[key] = Array.isArray(value)
      ? (value as unknown[]).map((group): unknown => {
          const handlers = isPlainObject(group) ? group['hooks'] : undefined;
          return Array.isArray(handlers)
            ? {
                ...(group as Record<string, unknown>),
                hooks: (handlers as unknown[]).map(withJsonKeys),
              }
            : group;
        })
      : value;
  }
  return Object.keys(hooks).length > 0 ? JSON.stringify({ hooks }, null, 2) : undefined;
}

interface PluginRoot {
  root: string;
  claude: boolean;
  /** The plugin's Codex settings, when it has any. */
  codex?: Record<string, unknown>;
  /** Whether Codex loads the plugin at all: it has a Codex or portable manifest. */
  codexPlugin: boolean;
}

function readIfExists(path: string): string | undefined {
  try {
    return existsSync(path) ? readFileSync(path, 'utf8') : undefined;
  } catch {
    return undefined;
  }
}

/** Describe the plugin rooted at a folder, or undefined when no manifest is there. */
function pluginAt(root: string): PluginRoot | undefined {
  const claudePath = join(root, '.claude-plugin', 'plugin.json');
  const portablePath = join(root, 'plugin.json');
  const overlayPath = join(root, '.codex-plugin', 'plugin.json');
  [claudePath, portablePath, overlayPath].forEach(trackInput);
  const claude = existsSync(claudePath);
  const portable = readIfExists(portablePath);
  const overlay = readIfExists(overlayPath);
  const inline = portable ? codexPluginSettingsOf(portablePath, portable) : undefined;
  const fromOverlay = overlay ? codexPluginSettingsOf(overlayPath, overlay) : undefined;
  const portableManifest =
    portable !== undefined && portable.includes('agent-plugins.org/schemas/');
  if (!claude && !overlay && !portableManifest) {
    return undefined;
  }
  return {
    root,
    claude,
    // An inline extensions["com.openai"] object replaces the overlay.
    codex: (inline ?? fromOverlay)?.settings,
    codexPlugin: overlay !== undefined || portableManifest,
  };
}

/** The hooks file paths a plugin's Codex settings point to, resolved from the plugin root. */
export function codexHooksPathsOf(root: string, settings: Record<string, unknown>): string[] {
  const value = settings['hooks'];
  const entries = typeof value === 'string' ? [value] : Array.isArray(value) ? value : [];
  return entries
    .filter((entry): entry is string => typeof entry === 'string' && entry.startsWith('./'))
    .map((entry) => resolve(root, entry));
}

/**
 * The plugin a hooks file belongs to. A plugin whose Codex settings name the file wins at
 * any depth, since manifest hook paths can nest. Otherwise it's the nearest plugin root up
 * to three levels above the file.
 */
function findPluginRootForFile(filePath: string): PluginRoot | undefined {
  const absolute = resolve(filePath);
  let current = dirname(absolute);
  let nearest: PluginRoot | undefined;
  for (let depth = 0; ; depth++) {
    const plugin = pluginAt(current);
    if (plugin) {
      if (plugin.codex && codexHooksPathsOf(plugin.root, plugin.codex).includes(absolute)) {
        return plugin;
      }
      if (!nearest && depth < 4) {
        nearest = plugin;
      }
    }
    const parent = dirname(current);
    if (parent === current) {
      return nearest;
    }
    current = parent;
  }
}

/** Whether a plugin's Codex settings name this file as one of its hooks files. */
export function isCodexPluginHookFile(filePath: string): boolean {
  const absolute = resolve(filePath);
  const plugin = findPluginRootForFile(absolute);
  return Boolean(plugin?.codex && codexHooksPathsOf(plugin.root, plugin.codex).includes(absolute));
}

/** The root of the plugin a hooks file belongs to, if it belongs to one. */
export function hookFilePluginRoot(filePath: string): string | undefined {
  return isCodexHooksPath(filePath) || isCodexConfigPath(filePath)
    ? undefined
    : findPluginRootForFile(filePath)?.root;
}

/**
 * The folder `$(git rev-parse --show-toplevel)` resolves to for a project hooks file: the
 * nearest folder above it that holds `.git`.
 */
export function hookFileProjectRoot(filePath: string): string | undefined {
  let current = dirname(resolve(filePath));
  for (;;) {
    if (existsSync(join(current, '.git'))) {
      return current;
    }
    const parent = dirname(current);
    if (parent === current) {
      break;
    }
    current = parent;
  }
  // Without a repository, such as for the user's ~/.codex/hooks.json, the session's git root
  // can't be known.
  return undefined;
}

/**
 * The agents that read a hooks file. Files outside any known location keep the Claude
 * Code checks claudelint has always applied.
 */
export function hookFileReaders(filePath: string): TargetAgent[] {
  if (isCodexHooksPath(filePath) || isCodexConfigPath(filePath)) {
    return ['codex'];
  }
  const absolute = resolve(filePath);
  // Claude Code settings files carry hooks too, and only Claude Code reads them. A file a
  // Codex plugin names as its hooks belongs to Codex even when it's called settings.json.
  if (/(^|[\\/])settings(\.local)?\.json$/.test(filePath) && !isCodexPluginHookFile(absolute)) {
    return ['claude-code'];
  }
  const plugin = findPluginRootForFile(absolute);
  if (!plugin) {
    return ['claude-code'];
  }

  const isDefault = absolute === resolve(plugin.root, 'hooks', 'hooks.json');
  let codex = false;
  if (plugin.codexPlugin) {
    const declared = plugin.codex?.['hooks'];
    if (declared === undefined) {
      codex = isDefault;
    } else {
      codex = codexHooksPathsOf(plugin.root, plugin.codex ?? {}).includes(absolute);
    }
  }
  const claude = plugin.claude && isDefault;
  const readers: TargetAgent[] = [];
  if (claude) {
    readers.push('claude-code');
  }
  if (codex) {
    readers.push('codex');
  }
  if (readers.length > 0) {
    return readers;
  }
  // Neither agent loads this file from where it is. Check it as the plugin's own format.
  return plugin.claude || !plugin.codexPlugin ? ['claude-code'] : ['codex'];
}

/** Hooks files that plugin manifests under a folder point Codex to, beyond the default. */
export function codexPluginHookFiles(pluginRoots: string[]): string[] {
  const found = new Set<string>();
  for (const root of pluginRoots) {
    const plugin = pluginAt(root);
    if (!plugin?.codex) continue;
    for (const path of codexHooksPathsOf(root, plugin.codex)) {
      // A manifest can name a hooks file with any extension.
      trackInput(path);
      if (existsSync(path)) {
        found.add(path);
      }
    }
  }
  return [...found];
}
