/**
 * Rule: plugin-description-required
 *
 * Validates that plugin description is present and non-empty
 *
 * The plugin description is a recommended field that explains what the plugin
 * does to users. It should not be empty or whitespace-only.
 */

import { Rule, RuleContext } from '../../types/rule';
import { safeParseJSON } from '../../utils/formats/json';
import { hasProperty, isString } from '../../utils/type-guards';

export const rule: Rule = {
  meta: {
    id: 'plugin-description-required',
    name: 'Plugin Description Required',
    description: 'Plugin manifests should include a nonblank description',
    category: 'Plugin',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/plugin/plugin-description-required',
    docs: {
      recommended: true,
      summary: 'Warns when plugin.json is missing a description field.',
      rationale:
        'A missing description prevents users from understanding what the plugin does before installing it.',
      details:
        'Claude Code can load a plugin without a description. claudelint recommends one so ' +
        'readers can tell what the plugin does before installing it. A missing `description`, ' +
        'a non-string value or a string containing only whitespace triggers a warning.',
      examples: {
        incorrect: [
          {
            description: 'Plugin with a missing description',
            code: '{\n  "name": "my-plugin",\n  "version": "1.0.0"\n}',
            language: 'json',
          },
          {
            description: 'Plugin with a whitespace-only description',
            code: '{\n  "name": "my-plugin",\n  "version": "1.0.0",\n  "description": "   "\n}',
            language: 'json',
          },
        ],
        correct: [
          {
            description: 'Plugin with a meaningful description',
            code: '{\n  "name": "my-plugin",\n  "version": "1.0.0",\n  "description": "Provides code review skills for TypeScript projects"\n}',
            language: 'json',
          },
        ],
      },
      howToFix:
        'Add a short `description` to `plugin.json` that explains what the plugin provides.',
      relatedRules: ['plugin-invalid-version'],
    },
  },
  validate: (context: RuleContext) => {
    const { filePath, fileContent } = context;

    // Only validate plugin.json files
    if (!filePath.endsWith('plugin.json')) {
      return;
    }

    const plugin = safeParseJSON(fileContent);
    if (!plugin) {
      return; // Invalid JSON handled by schema validation
    }

    // Check if description is missing or empty
    if (
      !hasProperty(plugin, 'description') ||
      !isString(plugin.description) ||
      plugin.description.trim().length === 0
    ) {
      context.report({
        message: 'Plugin description is recommended but missing or empty',
      });
    }
  },
};
