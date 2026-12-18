/**
 * Rule: plugin-codex-paths-invalid
 *
 * Checks the paths in a plugin's OpenAI-specific settings. Codex resolves them from the plugin
 * root, so they must start with ./, stay inside the plugin and point to files that exist.
 *
 * Source: https://developers.openai.com/plugins/build/plugins ("Path rules", "Bundled MCP
 * servers and lifecycle hooks").
 */

import { Rule, RuleContext } from '../../types/rule';
import { existsSync, realpathSync } from 'fs';
import { isAbsolute, relative, resolve, sep } from 'path';
import { codexPluginSettingsOf, pluginRootOf } from '../../utils/formats/plugin-manifest';
import {
  CODEX_PLUGIN_IMAGE_FIELDS,
  CODEX_PLUGIN_PATH_FIELDS,
} from '../../schemas/codex-plugin-manifest.schema';

/** Values with a URL scheme, such as https:, are not package paths. */
const URL_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

/** Whether a path, relative to a root, leaves that root. */
function leavesRoot(root: string, target: string): boolean {
  const fromRoot = relative(root, target);
  return fromRoot === '..' || fromRoot.startsWith(`..${sep}`) || isAbsolute(fromRoot);
}

/** Collect each path setting as [field label, value]. Values of the wrong type are skipped. */
function pathSettings(settings: Record<string, unknown>): Array<[string, string]> {
  const found: Array<[string, string]> = [];
  for (const field of CODEX_PLUGIN_PATH_FIELDS) {
    const value = settings[field];
    if (typeof value === 'string') found.push([field, value]);
  }
  const hooks = settings['hooks'];
  if (typeof hooks === 'string') {
    found.push(['hooks', hooks]);
  } else if (Array.isArray(hooks)) {
    hooks.forEach((entry, i) => {
      if (typeof entry === 'string') found.push([`hooks[${i}]`, entry]);
    });
  }
  const ui = settings['interface'];
  if (ui && typeof ui === 'object' && !Array.isArray(ui)) {
    const fields = ui as Record<string, unknown>;
    for (const field of CODEX_PLUGIN_IMAGE_FIELDS) {
      const value = fields[field];
      if (typeof value === 'string') found.push([`interface.${field}`, value]);
    }
    const screenshots = fields['screenshots'];
    if (Array.isArray(screenshots)) {
      screenshots.forEach((entry, i) => {
        if (typeof entry === 'string') found.push([`interface.screenshots[${i}]`, entry]);
      });
    }
  }
  return found;
}

export const rule: Rule = {
  meta: {
    id: 'plugin-codex-paths-invalid',
    name: 'Plugin Codex Paths Invalid',
    description:
      "A path in a plugin's Codex settings does not start with ./, leaves the plugin or is missing",
    category: 'Plugin',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.14.0',
    docUrl: 'https://claudelint.com/rules/plugin/plugin-codex-paths-invalid',
    docs: {
      recommended: true,
      summary:
        'Errors when a path in .codex-plugin/plugin.json or extensions["com.openai"] doesn\'t start with ./, leaves the plugin root or points to a missing file.',
      rationale:
        'Codex resolves these paths from the plugin root, so a wrong path drops the skills, apps, hooks or icons it names.',
      details:
        "Paths in a plugin's OpenAI-specific settings are relative to the plugin root and start " +
        'with `./`. That holds for the `extensions["com.openai"]` object in the root ' +
        '`plugin.json` and for `.codex-plugin/plugin.json`, whose paths also resolve from the ' +
        'plugin root, the folder that holds `.codex-plugin/`. This rule checks `skills`, ' +
        '`mcpServers`, `apps`, `onboardingSkill`, each path in `hooks`, and the icon, logo ' +
        'and screenshot paths in `interface`. Each path must start with `./`, stay inside the ' +
        'plugin root after symlinks are followed, and exist. Values with a URL scheme, such as ' +
        '`https://`, are skipped.',
      examples: {
        incorrect: [
          {
            description: 'A path without ./ and one that leaves the plugin',
            code:
              '{\n  "name": "my-plugin",\n  "skills": "skills/",\n' +
              '  "apps": "../shared/.app.json"\n}',
            language: 'json',
          },
        ],
        correct: [
          {
            description: 'Paths from the plugin root',
            code: '{\n  "name": "my-plugin",\n  "skills": "./skills/",\n  "apps": "./.app.json"\n}',
            language: 'json',
          },
        ],
      },
      howToFix:
        'Write the path from the plugin root with a leading ./, and keep the file inside the ' +
        'plugin. In .codex-plugin/plugin.json, the plugin root is the folder above .codex-plugin/.',
      relatedRules: ['plugin-codex-manifest-invalid', 'plugin-missing-file'],
      furtherReading: [
        {
          title: 'OpenAI: Package your plugin, path rules',
          url: 'https://developers.openai.com/plugins/build/plugins',
        },
      ],
    },
  },

  validate: (context: RuleContext) => {
    const { filePath, fileContent } = context;
    const found = codexPluginSettingsOf(filePath, fileContent);
    if (!found) {
      return;
    }
    const root = pluginRootOf(filePath);
    for (const [field, value] of pathSettings(found.settings)) {
      if (URL_SCHEME.test(value)) {
        continue;
      }
      const label = `${found.prefix}${field}`;
      if (!value.startsWith('./')) {
        context.report({ message: `${label} must start with ./ (found "${value}")` });
        continue;
      }
      const target = resolve(root, value);
      if (leavesRoot(root, target)) {
        context.report({ message: `${label} points outside the plugin root: ${value}` });
        continue;
      }
      context.dependsOn?.(target);
      if (!existsSync(target)) {
        context.report({ message: `${label} points to a missing path: ${value}` });
        continue;
      }
      // A symlink inside the plugin can still lead outside it, and clients compare the
      // resolved paths.
      if (leavesRoot(realpathSync(root), realpathSync(target))) {
        context.report({ message: `${label} resolves outside the plugin root: ${value}` });
      }
    }
  },
};
