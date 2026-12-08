/**
 * Rule: plugin-settings-deprecated
 *
 * Flags the plugin `settings` key in plugin.json and in marketplace.json plugin entries.
 * The Claude Code plugin manifest and marketplace docs no longer document it, and the
 * schemas drop keys they do not model, so without this rule an existing value would pass
 * silently and unvalidated.
 * Authority: docs-baseline/plugins-reference.md (December 2026 refresh removed the key).
 */

import { basename } from 'path';
import { Rule } from '../../types/rule';
import { safeParseJSON } from '../../utils/formats/json';
import { isObject } from '../../utils/type-guards';

/**
 * Warns when a plugin manifest or marketplace entry still sets `settings`
 */
export const rule: Rule = {
  meta: {
    id: 'plugin-settings-deprecated',
    name: 'Plugin Settings Deprecated',
    description: 'The plugin settings key is no longer documented by Claude Code',
    category: 'Plugin',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.11.0',
    docUrl: 'https://claudelint.com/rules/plugin/plugin-settings-deprecated',
    docs: {
      recommended: true,
      summary:
        'Warns when plugin.json or a marketplace.json plugin entry still sets the undocumented settings key.',
      rationale:
        'Claude Code removed the plugin settings key from its manifest documentation, ' +
        'so current versions may ignore it and claudelint no longer validates its shape.',
      details:
        'The plugin `settings` key applied `agent` and `subagentStatusLine` defaults while the ' +
        'plugin was enabled. The Claude Code plugin manifest reference no longer documents it. ' +
        'This rule warns when `settings` appears at the top level of `plugin.json` or in a ' +
        'plugin entry of `marketplace.json`. A `settings` object inside an inline LSP server ' +
        'configuration is a different, documented field and is not flagged.',
      examples: {
        incorrect: [
          {
            description: 'Plugin manifest that still sets plugin defaults',
            code:
              '{\n' +
              '  "name": "my-plugin",\n' +
              '  "settings": {\n' +
              '    "agent": "reviewer"\n' +
              '  }\n' +
              '}',
            language: 'json',
          },
        ],
        correct: [
          {
            description: 'Plugin manifest without the settings key',
            code: '{\n  "name": "my-plugin",\n  "agents": "./agents"\n}',
            language: 'json',
          },
        ],
      },
      howToFix:
        'Remove the `settings` key from plugin.json, or from the plugin entry in marketplace.json.',
      whenNotToUse:
        'Disable this rule when the plugin must keep working with older Claude Code versions ' +
        'that still read the plugin settings key.',
      relatedRules: ['settings-subagent-status-line-deprecated', 'plugin-commands-deprecated'],
    },
  },

  validate: (context) => {
    const { filePath, fileContent } = context;
    const fileName = basename(filePath);
    const data = safeParseJSON(fileContent);
    if (!isObject(data)) return;

    if (fileName === 'plugin.json' && 'settings' in data) {
      context.report({ message: '"settings" is no longer documented for plugin.json' });
      return;
    }

    if (fileName !== 'marketplace.json' || !Array.isArray(data.plugins)) return;
    data.plugins.forEach((entry: unknown, index: number) => {
      if (isObject(entry) && 'settings' in entry) {
        context.report({
          message: `plugins[${index}].settings is no longer documented for marketplace entries`,
        });
      }
    });
  },
};
