/**
 * Rule: plugin-portable-manifest-unknown-keys
 *
 * Reports top-level keys in a portable plugin.json that the Agent Plugins version it targets
 * doesn't define. Clients report and ignore them, so a misspelled field is silently lost.
 *
 * Source: https://agent-plugins.org/specification (section 5.2, "Manifest object").
 */

import { Rule, RuleContext } from '../../types/rule';
import {
  isPortablePluginManifestFile,
  parseManifestObject,
} from '../../utils/formats/plugin-manifest';
import {
  AGENT_PLUGINS_VERSIONS,
  AGENT_PLUGIN_MANIFEST_SCHEMAS,
  AgentPluginsVersion,
  agentPluginsVersionOf,
} from '../../schemas/agent-plugin-manifest.schema';

/** The first modeled version that defines a key, if any does. */
function versionDefining(key: string): AgentPluginsVersion | undefined {
  return AGENT_PLUGINS_VERSIONS.find((v) => key in AGENT_PLUGIN_MANIFEST_SCHEMAS[v].shape);
}

export const rule: Rule = {
  meta: {
    id: 'plugin-portable-manifest-unknown-keys',
    name: 'Plugin Portable Manifest Unknown Keys',
    description:
      'A portable plugin.json has top-level keys its Agent Plugins version does not define',
    category: 'Plugin',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.14.0',
    docUrl: 'https://claudelint.com/rules/plugin/plugin-portable-manifest-unknown-keys',
    docs: {
      recommended: true,
      summary:
        'Warns about top-level keys in a portable plugin.json that its Agent Plugins version does not define.',
      rationale:
        'Clients report and ignore unknown keys, so a misspelled field or one from a newer version has no effect.',
      details:
        'The Agent Plugins specification has clients report unrecognized top-level properties ' +
        'in `plugin.json` and ignore them. This rule reports them while you edit. A key that a ' +
        'newer version defines, such as `displayName` in a 1.0.0 manifest, gets a note saying ' +
        'which version added it. Put client-specific settings under `extensions`, keyed by a ' +
        'reverse-domain namespace such as `com.openai`. Manifests that target a version newer ' +
        'than claudelint knows are not checked.',
      examples: {
        incorrect: [
          {
            description: 'A Codex setting at the top level',
            code:
              '{\n  "$schema": "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json",\n' +
              '  "name": "my-plugin",\n  "interface": { "displayName": "My Plugin" }\n}',
            language: 'json',
          },
        ],
        correct: [
          {
            description: 'The Codex setting under its extension namespace',
            code:
              '{\n  "$schema": "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json",\n' +
              '  "name": "my-plugin",\n' +
              '  "extensions": {\n    "com.openai": { "interface": { "displayName": "My Plugin" } }\n  }\n}',
            language: 'json',
          },
        ],
      },
      howToFix:
        'Fix the spelling, move client-specific settings under `extensions`, or update ' +
        '`$schema` to the version that defines the key.',
      relatedRules: ['plugin-portable-manifest-invalid'],
      furtherReading: [
        { title: 'Agent Plugins specification', url: 'https://agent-plugins.org/specification' },
      ],
    },
  },

  validate: (context: RuleContext) => {
    const { filePath, fileContent } = context;
    if (!isPortablePluginManifestFile(filePath, fileContent)) {
      return;
    }
    const manifest = parseManifestObject(fileContent);
    const version = agentPluginsVersionOf(manifest?.['$schema']) as AgentPluginsVersion | undefined;
    if (!manifest || !version || !AGENT_PLUGINS_VERSIONS.includes(version)) {
      return;
    }

    const known = AGENT_PLUGIN_MANIFEST_SCHEMAS[version].shape;
    for (const key of Object.keys(manifest)) {
      if (key in known) {
        continue;
      }
      const definedIn = versionDefining(key);
      const note = definedIn ? `. It was added in Agent Plugins ${definedIn}` : '';
      context.report({
        message: `Unknown top-level key "${key}" for Agent Plugins ${version}${note}`,
      });
    }
  },
};
