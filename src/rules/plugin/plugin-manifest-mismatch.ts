/**
 * Rule: plugin-manifest-mismatch
 *
 * A plugin can ship one portable root plugin.json and client manifests in .claude-plugin/
 * and .codex-plugin/. Their name and version identify the same plugin, so this rule
 * reports when they disagree. Descriptions are left alone: publishers often word them for
 * each agent, such as "Official Expo skills for Codex".
 */

import { Rule, RuleContext } from '../../types/rule';
import { existsSync, readFileSync } from 'fs';
import { basename, dirname, join, relative, resolve } from 'path';
import {
  isClaudePluginManifestPath,
  isCodexPluginManifestPath,
  isPortablePluginManifest,
  parseManifestObject,
} from '../../utils/formats/plugin-manifest';

const FIELDS = ['name', 'version'] as const;

/** The plugin root a manifest path belongs to. */
function rootOf(filePath: string): string {
  const folder = dirname(resolve(filePath));
  return isClaudePluginManifestPath(filePath) || isCodexPluginManifestPath(filePath)
    ? dirname(folder)
    : folder;
}

/** The plugin's manifests, in the order they're compared: portable, Claude Code, Codex. */
function manifestsIn(
  root: string,
  current: string,
  currentContent: string
): Array<{ path: string; manifest: Record<string, unknown> }> {
  const found: Array<{ path: string; manifest: Record<string, unknown> }> = [];
  for (const path of [
    join(root, 'plugin.json'),
    join(root, '.claude-plugin', 'plugin.json'),
    join(root, '.codex-plugin', 'plugin.json'),
  ]) {
    let content: string | undefined;
    if (path === current) {
      content = currentContent;
    } else if (existsSync(path)) {
      try {
        content = readFileSync(path, 'utf8');
      } catch {
        content = undefined;
      }
    }
    if (content === undefined) continue;
    // A root plugin.json counts only when it's a portable manifest.
    if (path === join(root, 'plugin.json') && !isPortablePluginManifest(content)) continue;
    const manifest = parseManifestObject(content);
    if (manifest) found.push({ path, manifest });
  }
  return found;
}

export const rule: Rule = {
  meta: {
    id: 'plugin-manifest-mismatch',
    name: 'Plugin Manifest Mismatch',
    description: "A plugin's manifests disagree on its name or version",
    category: 'Plugin',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.15.0',
    docUrl: 'https://claudelint.com/rules/plugin/plugin-manifest-mismatch',
    docs: {
      recommended: true,
      summary:
        "Errors when a plugin's portable plugin.json, .claude-plugin/plugin.json and .codex-plugin/plugin.json give different names or versions.",
      rationale:
        'Each agent reads its own manifest, so drift means Claude Code and Codex install, update or list the plugin differently.',
      details:
        'A plugin can ship a portable root `plugin.json` (Agent Plugins), `.claude-plugin/plugin.json` ' +
        'for Claude Code and `.codex-plugin/plugin.json` for Codex. They describe one plugin, so ' +
        'their `name` and `version` should match. This rule compares the ' +
        'manifests in each plugin folder. Each manifest reports the fields where it differs from ' +
        'another and names those files, with every value in the fix suggestion, so the mismatch ' +
        'shows up even when you lint ' +
        'only one of the files. A field missing from a manifest ' +
        'is not compared, and a root `plugin.json` counts only when its `$schema` is an Agent ' +
        'Plugins manifest schema. Descriptions are not compared, because publishers often word ' +
        'them for each agent.',
      examples: {
        incorrect: [
          {
            description: '`plugin.json` declares version 1.2.0',
            code: '{ "$schema": "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json", "name": "notes", "version": "1.2.0" }',
            language: 'json',
          },
          {
            description: '`.codex-plugin/plugin.json` still declares 1.1.0',
            code: '{ "name": "notes", "version": "1.1.0" }',
            language: 'json',
          },
        ],
        correct: [
          {
            description: '`plugin.json` declares version 1.2.0',
            code: '{ "$schema": "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json", "name": "notes", "version": "1.2.0" }',
            language: 'json',
          },
          {
            description: '`.codex-plugin/plugin.json` declares the same version',
            code: '{ "name": "notes", "version": "1.2.0" }',
            language: 'json',
          },
        ],
      },
      howToFix:
        'Update every manifest to the same value, ideally from one script that bumps them together.',
      relatedRules: ['plugin-portable-manifest-invalid', 'plugin-codex-manifest-invalid'],
    },
  },

  validate: (context: RuleContext) => {
    const { filePath, fileContent } = context;
    if (basename(filePath) !== 'plugin.json') {
      return;
    }
    const current = resolve(filePath);
    const root = rootOf(filePath);
    for (const name of [
      'plugin.json',
      join('.claude-plugin', 'plugin.json'),
      join('.codex-plugin', 'plugin.json'),
    ]) {
      context.dependsOn?.(join(root, name));
    }
    const manifests = manifestsIn(root, current, fileContent);
    // Each manifest reports its own disagreements. The rule can't know which of the plugin's
    // manifests are in this run, so reporting from only one of them could miss the mismatch.
    const self = manifests.find((entry) => entry.path === current);
    if (manifests.length < 2 || !self) {
      return;
    }
    for (const field of FIELDS) {
      if (typeof self.manifest[field] !== 'string') continue;
      const own = self.manifest[field];
      const values = manifests
        .filter(({ manifest }) => typeof manifest[field] === 'string')
        .map(({ path, manifest }) => ({ path, value: manifest[field] as string }));
      const others = values.filter((entry) => entry.value !== own);
      if (others.length === 0) continue;
      // The message names the files, which keeps it under 100 characters. The fix suggestion
      // lists every file's value.
      context.report({
        message: `${field} differs from ${others.map((o) => relative(root, o.path)).join(' and ')}`,
        fix:
          `Use one ${field} in every manifest. Now: ` +
          values.map(({ path, value }) => `${relative(root, path)} "${value}"`).join(', '),
      });
    }
  },
};
