/**
 * Rule: plugin-codex-manifest-invalid
 *
 * Validates a plugin's OpenAI-specific settings: `.codex-plugin/plugin.json`, or the
 * `extensions["com.openai"]` object in a portable root plugin.json.
 *
 * Source: https://developers.openai.com/plugins/build/plugins ("Add OpenAI-specific metadata").
 */

import { Rule, RuleContext } from '../../types/rule';
import { safeParseJSON } from '../../utils/formats/json';
import {
  codexPluginSettingsOf,
  isCodexPluginManifestPath,
} from '../../utils/formats/plugin-manifest';
import {
  CodexPluginManifestSchema,
  CodexPluginSettingsSchema,
} from '../../schemas/codex-plugin-manifest.schema';

export const rule: Rule = {
  meta: {
    id: 'plugin-codex-manifest-invalid',
    name: 'Plugin Codex Manifest Invalid',
    description: "A plugin's Codex settings are not valid JSON or have a field of the wrong type",
    category: 'Plugin',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.14.0',
    docUrl: 'https://claudelint.com/rules/plugin/plugin-codex-manifest-invalid',
    docs: {
      recommended: true,
      summary:
        'Errors when .codex-plugin/plugin.json or extensions["com.openai"] is invalid JSON or has a field of the wrong type.',
      rationale:
        'Codex reads these settings for how a plugin appears and which apps, hooks and onboarding skill it loads.',
      details:
        'Codex reads a plugin\'s OpenAI-specific settings from the `extensions["com.openai"]` ' +
        'object in the root `plugin.json`, or from `.codex-plugin/plugin.json` in packages ' +
        'that predate portable manifests. This rule checks that the Codex manifest is a JSON ' +
        'object and that documented fields have the right types: `skills`, `mcpServers`, ' +
        '`apps` and `onboardingSkill` are strings, `hooks` is a path, a list of paths, an ' +
        'inline hooks object or a list of them, and `interface` is an object whose text fields ' +
        'are strings and whose `defaultPrompt` and `capabilities` are lists of strings. Fields ' +
        'the documentation does not list are allowed, because published plugins use some. Paths ' +
        'are checked by `plugin-codex-paths-invalid`.',
      examples: {
        incorrect: [
          {
            description: 'defaultPrompt as a single string',
            code:
              '{\n  "name": "my-plugin",\n' +
              '  "interface": { "defaultPrompt": "Use My Plugin to triage follow-ups." }\n}',
            language: 'json',
          },
        ],
        correct: [
          {
            description: 'defaultPrompt as a list',
            code:
              '{\n  "name": "my-plugin",\n' +
              '  "interface": { "defaultPrompt": ["Use My Plugin to triage follow-ups."] }\n}',
            language: 'json',
          },
        ],
      },
      howToFix: 'Fix the JSON syntax or change the field reported to the documented type.',
      relatedRules: ['plugin-codex-paths-invalid', 'plugin-portable-manifest-invalid'],
      furtherReading: [
        {
          title: 'OpenAI: Package your plugin',
          url: 'https://developers.openai.com/plugins/build/plugins',
        },
      ],
    },
  },

  validate: (context: RuleContext) => {
    const { filePath, fileContent } = context;
    if (isCodexPluginManifestPath(filePath)) {
      const parsed = safeParseJSON(fileContent);
      if (parsed === undefined || parsed === null) {
        context.report({ message: 'Invalid JSON in .codex-plugin/plugin.json' });
        return;
      }
      if (typeof parsed !== 'object' || Array.isArray(parsed)) {
        context.report({ message: '.codex-plugin/plugin.json must be a JSON object' });
        return;
      }
    }

    const found = codexPluginSettingsOf(filePath, fileContent);
    if (!found) {
      return;
    }
    const schema = found.prefix ? CodexPluginSettingsSchema : CodexPluginManifestSchema;
    const result = schema.safeParse(found.settings);
    if (result.success) {
      return;
    }
    for (const issue of result.error.issues) {
      const path = issue.path.length > 0 ? `${found.prefix}${issue.path.join('.')}: ` : '';
      context.report({ message: `${path}${issue.message}` });
    }
  },
};
