/**
 * Rule: plugin-portable-manifest-invalid
 *
 * Validates a portable plugin manifest, the root plugin.json defined by the Agent Plugins
 * specification, against the schema for the version its `$schema` names.
 *
 * Source: https://agent-plugins.org/specification (section 5, "Manifest").
 */

import { Rule, RuleContext } from '../../types/rule';
import {
  isPortablePluginManifestFile,
  parseManifestObject,
} from '../../utils/formats/plugin-manifest';
import {
  AGENT_PLUGINS_VERSIONS,
  agentPluginManifestSchemaFor,
  agentPluginsSchemaId,
  agentPluginsVersionOf,
  isNewerAgentPluginsVersion,
} from '../../schemas/agent-plugin-manifest.schema';

const LATEST = AGENT_PLUGINS_VERSIONS[AGENT_PLUGINS_VERSIONS.length - 1];

export const rule: Rule = {
  meta: {
    id: 'plugin-portable-manifest-invalid',
    name: 'Plugin Portable Manifest Invalid',
    description: 'A portable plugin.json does not match the Agent Plugins manifest schema',
    category: 'Plugin',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.14.0',
    docUrl: 'https://claudelint.com/rules/plugin/plugin-portable-manifest-invalid',
    docs: {
      recommended: true,
      summary:
        'Errors when a portable plugin.json has an unknown $schema, an invalid name or a field of the wrong type.',
      rationale:
        'The Agent Plugins specification makes every schema violation other than an unknown key fatal, so clients refuse to load the plugin.',
      details:
        'A portable plugin manifest is a root `plugin.json` whose `$schema` is an Agent Plugins ' +
        'manifest schema, such as `https://agent-plugins.org/schemas/1.1.0/plugin.schema.json`. ' +
        'Codex reads it as the main manifest, and other Agent Plugins clients read it too. This ' +
        'rule checks the manifest against the schema for the version `$schema` names: `name` ' +
        'is required and uses 1 to 64 lowercase letters, digits, hyphens and periods, the ' +
        'metadata fields are strings, `author` has only `name`, `email` and `url`, ' +
        '`keywords` is a list of strings, and each `extensions` entry is an object. A ' +
        '`$schema` for a version newer than claudelint knows is checked against the latest ' +
        'version it knows. Unknown top-level keys are reported separately by ' +
        '`plugin-portable-manifest-unknown-keys`, because the specification has clients ignore ' +
        'them.',
      examples: {
        incorrect: [
          {
            description: 'A name with uppercase letters and spaces',
            code:
              '{\n  "$schema": "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json",\n' +
              '  "name": "My Plugin"\n}',
            language: 'json',
          },
          {
            description: 'Keywords as one string',
            code:
              '{\n  "$schema": "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json",\n' +
              '  "name": "my-plugin",\n  "keywords": "research, crm"\n}',
            language: 'json',
          },
        ],
        correct: [
          {
            description: 'A portable manifest with metadata',
            code:
              '{\n  "$schema": "https://agent-plugins.org/schemas/1.1.0/plugin.schema.json",\n' +
              '  "name": "my-plugin",\n  "version": "0.1.0",\n' +
              '  "description": "Bundle reusable skills and MCP servers.",\n' +
              '  "keywords": ["research", "crm"]\n}',
            language: 'json',
          },
        ],
      },
      howToFix:
        'Fix the field reported. Use the canonical `$schema` identifier for your specification ' +
        'version, and a lowercase hyphenated `name`.',
      relatedRules: ['plugin-portable-manifest-unknown-keys', 'plugin-codex-manifest-invalid'],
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
    if (!manifest) {
      return;
    }

    const schemaId = manifest['$schema'];
    const version = agentPluginsVersionOf(schemaId);
    if (!version) {
      context.report({
        message:
          `$schema "${String(schemaId)}" is not an Agent Plugins manifest schema identifier. ` +
          `Use ${agentPluginsSchemaId(LATEST)}`,
      });
      return;
    }

    const newer = isNewerAgentPluginsVersion(version);
    const subject = newer ? { ...manifest, $schema: agentPluginsSchemaId(LATEST) } : manifest;
    const result = agentPluginManifestSchemaFor(version).safeParse(subject);
    if (result.success) {
      return;
    }
    for (const issue of result.error.issues) {
      if (newer && issue.path[0] === '$schema') {
        continue;
      }
      const path = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
      context.report({ message: `${path}${issue.message}` });
    }
  },
};
