/**
 * Rule: plugin-json-wrong-location
 *
 * Validates that plugin.json is inside .claude-plugin/ directory, not at repository root
 *
 * The plugin.json file must be at .claude-plugin/plugin.json to be properly
 * discovered by Claude Code. It should not be at the repository root.
 *
 * A portable manifest that declares the Agent Plugins `$schema`, and a Codex manifest in
 * `.codex-plugin/`, are other plugin formats and belong where they are.
 *
 * Reference: https://code.claude.com/docs/en/plugins-reference#plugin-directory-structure
 */

import { Rule, RuleContext } from '../../types/rule';
import { isNonClaudePluginManifest } from '../../utils/formats/plugin-manifest';

export const rule: Rule = {
  meta: {
    id: 'plugin-json-wrong-location',
    name: 'Plugin JSON Wrong Location',
    description: 'The Claude Code plugin manifest belongs at .claude-plugin/plugin.json',
    category: 'Plugin',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/plugin/plugin-json-wrong-location',
    docs: {
      recommended: true,
      summary: 'Ensures plugin.json is inside the .claude-plugin/ directory.',
      rationale:
        'A misplaced plugin.json is not discovered by Claude Code, making the plugin invisible.',
      details:
        'Claude Code discovers a plugin through `.claude-plugin/plugin.json`. A Claude Code ' +
        'manifest at the plugin root goes undiscovered.\n\n' +
        'A root `plugin.json` with an Agent Plugins `$schema` is a valid portable manifest. ' +
        'Codex also accepts a separate manifest at `.codex-plugin/plugin.json`. Both locations ' +
        'are exempt from this check.',
      examples: {
        incorrect: [
          {
            description: 'Claude Code manifest placed at the plugin root',
            code: 'my-plugin/\n  plugin.json        <-- wrong location\n  .claude/\n    skills/',
          },
        ],
        correct: [
          {
            description: 'plugin.json inside .claude-plugin/ directory',
            code: 'my-plugin/\n  .claude-plugin/\n    plugin.json      <-- correct location\n  .claude/\n    skills/',
          },
          {
            description:
              'Portable Agent Plugins manifest at the root, beside the Claude Code manifest',
            code: 'my-plugin/\n  plugin.json        <-- declares https://agent-plugins.org/schemas/... as $schema\n  .claude-plugin/\n    plugin.json\n  skills/',
          },
        ],
      },
      howToFix: 'Move the Claude Code manifest to `.claude-plugin/plugin.json` at the plugin root.',
      relatedRules: ['plugin-components-wrong-location'],
    },
  },
  validate: (context: RuleContext) => {
    const { filePath, fileContent } = context;

    // Only validate plugin.json files
    if (!filePath.endsWith('plugin.json')) {
      return;
    }

    // Portable and Codex manifests are other plugin formats with their own locations
    if (isNonClaudePluginManifest(filePath, fileContent)) {
      return;
    }

    // Check if plugin.json is NOT inside .claude-plugin/ directory
    if (!filePath.includes('.claude-plugin/')) {
      context.report({
        message: 'plugin.json must be at .claude-plugin/plugin.json, not at repository root',
      });
    }
  },
};
