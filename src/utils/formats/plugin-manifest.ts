/**
 * Helpers for telling plugin manifest formats apart.
 *
 * A repository can ship one plugin through several manifests: a portable root
 * `plugin.json` (Agent Plugins specification), `.claude-plugin/plugin.json` for Claude Code
 * and `.codex-plugin/plugin.json` for Codex. Only the Claude Code manifest follows the
 * Claude Code plugin schema and location rules.
 */

import { safeParseJSON } from './json';

/** `$schema` prefix of the Agent Plugins specification's plugin manifest schema. */
export const AGENT_PLUGINS_SCHEMA_PREFIX = 'https://agent-plugins.org/schemas/';

/**
 * Whether manifest content declares the Agent Plugins portable manifest schema.
 *
 * @see https://agent-plugins.org/specification
 */
export function isPortablePluginManifest(content: string): boolean {
  const manifest = safeParseJSON(content);
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    return false;
  }
  const schema = (manifest as Record<string, unknown>)['$schema'];
  return typeof schema === 'string' && schema.startsWith(AGENT_PLUGINS_SCHEMA_PREFIX);
}

/** Whether a manifest path is a Codex plugin manifest (`.codex-plugin/plugin.json`). */
export function isCodexPluginManifestPath(filePath: string): boolean {
  return /(^|[\\/])\.codex-plugin[\\/]plugin\.json$/.test(filePath);
}
