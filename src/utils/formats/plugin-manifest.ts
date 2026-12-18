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

/** Whether a manifest path is the Claude Code plugin manifest (`.claude-plugin/plugin.json`). */
export function isClaudePluginManifestPath(filePath: string): boolean {
  return /(^|[\\/])\.claude-plugin[\\/]plugin\.json$/.test(filePath);
}

/**
 * Whether a plugin.json belongs to another plugin format: a Codex manifest, or a portable
 * Agent Plugins manifest outside `.claude-plugin/`. A manifest at
 * `.claude-plugin/plugin.json` is always the Claude Code manifest, whatever `$schema` it
 * declares.
 */
export function isNonClaudePluginManifest(filePath: string, content: string): boolean {
  if (isClaudePluginManifestPath(filePath)) {
    return false;
  }
  return isCodexPluginManifestPath(filePath) || isPortablePluginManifest(content);
}
