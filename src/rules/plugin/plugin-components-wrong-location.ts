/**
 * Rule: plugin-components-wrong-location
 *
 * Detects component directories accidentally placed beside the plugin metadata.
 */

import { Rule, RuleContext } from '../../types/rule';
import { fileExists } from '../../utils/filesystem/files';
import { basename, dirname, join } from 'path';

export const rule: Rule = {
  meta: {
    id: 'plugin-components-wrong-location',
    name: 'Plugin Components Wrong Location',
    description: 'Plugin components belong at the plugin root',
    category: 'Plugin',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/plugin/plugin-components-wrong-location',
    docs: {
      recommended: true,
      summary: 'Warns when component directories are inside `.claude-plugin/`.',
      rationale: 'Claude Code looks for plugin components relative to the plugin root.',
      details:
        'Keep `plugin.json` and `marketplace.json` in `.claude-plugin/`. Put directories such as ' +
        '`skills/`, `agents/`, `commands/` and `hooks/` alongside `.claude-plugin/` at the plugin root.',
      examples: {
        incorrect: [
          {
            description: 'Skills placed in .claude-plugin/ directory',
            code:
              'my-plugin/\n' +
              '  .claude-plugin/\n' +
              '    plugin.json\n' +
              '    skills/         <-- wrong location\n' +
              '      my-skill/',
          },
        ],
        correct: [
          {
            description: 'Skills at the plugin root',
            code:
              'my-plugin/\n' +
              '  .claude-plugin/\n' +
              '    plugin.json\n' +
              '  skills/           <-- correct location\n' +
              '    my-skill/',
          },
        ],
      },
      howToFix:
        'Move the component directory to the plugin root and update its path in `plugin.json`.',
      relatedRules: ['plugin-json-wrong-location', 'plugin-missing-file'],
    },
  },
  validate: async (context: RuleContext) => {
    const { filePath } = context;

    // Only validate plugin.json files
    if (!filePath.endsWith('plugin.json')) {
      return;
    }

    const manifestDir = dirname(filePath);
    const metadataDir =
      basename(manifestDir) === '.claude-plugin'
        ? manifestDir
        : join(manifestDir, '.claude-plugin');

    // Check each component type
    const componentsToCheck = [
      'skills',
      'agents',
      'hooks',
      'commands',
      'mcpServers',
      'lspServers',
      'outputStyles',
    ];
    for (const component of componentsToCheck) {
      const wrongPath = join(metadataDir, component);
      context.dependsOn?.(wrongPath);
      if (await fileExists(wrongPath)) {
        context.report({
          message: `${component} directory belongs at the plugin root`,
        });
      }
    }
  },
};
