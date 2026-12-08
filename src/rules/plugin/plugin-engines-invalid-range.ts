/**
 * Rule: plugin-engines-invalid-range
 *
 * Validates engines["claude-code"] in plugin.json and in marketplace.json plugin entries.
 * Authority: docs-baseline/plugin-marketplaces.md, validation messages:
 * 'Must be a version range such as ">=2.1.0"; got "<value>". It will be ignored at load time.'
 */

import { basename } from 'path';
import { Rule } from '../../types/rule';
import { safeParseJSON } from '../../utils/formats/json';
import { isValidSemverRange } from '../../utils/patterns';
import { isObject } from '../../utils/type-guards';

/** The engines["claude-code"] value when it is a string that is not a version range */
function invalidClaudeCodeRange(entry: unknown): string | undefined {
  if (!isObject(entry) || !isObject(entry.engines)) return undefined;
  const range = entry.engines['claude-code'];
  if (typeof range !== 'string' || isValidSemverRange(range)) return undefined;
  return range;
}

/**
 * Reports engines["claude-code"] values that are not semver ranges
 */
export const rule: Rule = {
  meta: {
    id: 'plugin-engines-invalid-range',
    name: 'Plugin Engines Invalid Range',
    description: 'engines["claude-code"] must be a semver range',
    category: 'Plugin',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.12.0',
    docUrl: 'https://claudelint.com/rules/plugin/plugin-engines-invalid-range',
    docs: {
      recommended: true,
      summary:
        'Errors when engines["claude-code"] in plugin.json or a marketplace entry is not a semver range.',
      rationale:
        'Claude Code ignores an engines value it cannot parse as a version range, so the plugin ' +
        'loads on Claude Code versions it was meant to exclude.',
      details:
        'The `engines` field lists the Claude Code versions a plugin works on, as a ' +
        '[semver range](https://github.com/npm/node-semver#ranges) under the `claude-code` key. ' +
        'Claude Code reports a value that is not a range and ignores it at load time. This rule ' +
        'checks `engines["claude-code"]` at the top level of `plugin.json` and in each plugin ' +
        'entry of `marketplace.json`, using the same range grammar as npm.',
      examples: {
        incorrect: [
          {
            description: 'A version keyword instead of a range',
            code: '{\n  "name": "my-plugin",\n  "engines": { "claude-code": "latest" }\n}',
            language: 'json',
          },
        ],
        correct: [
          {
            description: 'A minimum Claude Code version',
            code: '{\n  "name": "my-plugin",\n  "engines": { "claude-code": ">=2.1.400" }\n}',
            language: 'json',
          },
        ],
      },
      howToFix:
        'Write a semver range such as `">=2.1.400"`, `"^2.1"`, or `">=2.1.0 <3.0.0"`, or remove ' +
        'the `engines` field.',
      relatedRules: ['plugin-invalid-version', 'plugin-invalid-marketplace-manifest'],
    },
  },

  validate: (context) => {
    const { filePath, fileContent } = context;
    const fileName = basename(filePath);
    const data = safeParseJSON(fileContent);

    if (fileName === 'plugin.json') {
      const range = invalidClaudeCodeRange(data);
      if (range !== undefined) {
        context.report({ message: `engines["claude-code"] is not a version range: "${range}"` });
      }
      return;
    }

    if (fileName !== 'marketplace.json' || !isObject(data) || !Array.isArray(data.plugins)) return;
    data.plugins.forEach((entry: unknown, index: number) => {
      const range = invalidClaudeCodeRange(entry);
      if (range !== undefined) {
        context.report({
          message: `plugins[${index}].engines["claude-code"] is not a version range: "${range}"`,
        });
      }
    });
  },
};
