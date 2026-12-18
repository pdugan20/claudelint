/**
 * Rule: skill-openai-yaml-unknown-keys
 *
 * Warns about keys in a skill's agents/openai.yaml that Codex's docs don't describe.
 */

import { Rule, RuleContext } from '../../types/rule';
import { parseUntrustedYaml, reusesYamlNode } from '../../utils/formats/yaml';
import { schemaKeyPaths } from '../../utils/formats/schema-paths';
import {
  CodexSkillMetadataSchema,
  isCodexSkillMetadataPath,
} from '../../schemas/codex-skill-metadata.schema';

const KNOWN_PATHS = schemaKeyPaths(CodexSkillMetadataSchema);

/** Dotted key paths in a parsed YAML value, with list items as `*`. */
function keyPaths(value: unknown, prefix = ''): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((item) => keyPaths(item, `${prefix}*.`));
  }
  if (!value || typeof value !== 'object') {
    return [];
  }
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) => [
    prefix + key,
    ...keyPaths(child, `${prefix}${key}.`),
  ]);
}

export const rule: Rule = {
  meta: {
    id: 'skill-openai-yaml-unknown-keys',
    name: 'Skill openai.yaml Unknown Keys',
    description: "Unknown key in a skill's agents/openai.yaml",
    category: 'Skills',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.14.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-openai-yaml-unknown-keys',
    docs: {
      recommended: true,
      summary:
        "Warns when a skill's agents/openai.yaml has keys that Codex's documentation doesn't describe.",
      rationale: 'An unknown key is usually a misspelled setting that ChatGPT and Codex ignore.',
      details:
        "Codex's docs describe these keys in `agents/openai.yaml`: `interface` (`display_name`, " +
        '`short_description`, `icon_small`, `icon_large`, `brand_color`, `default_prompt`), ' +
        '`policy` (`allow_implicit_invocation`) and `dependencies.tools` entries (`type`, ' +
        '`value`, `description`, `transport`, `url`). This rule reports any other key, at any ' +
        'depth, so a typo such as `allow_implicit_invokation` is caught.',
      examples: {
        incorrect: [
          {
            description: 'A misspelled policy key',
            code: 'policy:\n  allow_implicit_invokation: false',
            language: 'yaml',
          },
        ],
        correct: [
          {
            description: 'Documented keys only',
            code: 'policy:\n  allow_implicit_invocation: false',
            language: 'yaml',
          },
        ],
      },
      howToFix: 'Correct the spelling, or remove the key if ChatGPT and Codex do not support it.',
      relatedRules: ['skill-openai-yaml-invalid'],
    },
  },

  validate: (context: RuleContext) => {
    const { filePath, fileContent } = context;
    if (!isCodexSkillMetadataPath(filePath)) {
      return;
    }

    let parsed: unknown;
    try {
      parsed = parseUntrustedYaml(fileContent);
    } catch {
      return; // Reported by skill-openai-yaml-invalid.
    }
    if (reusesYamlNode(parsed)) {
      return;
    }

    for (const path of keyPaths(parsed)) {
      if (!KNOWN_PATHS.has(path)) {
        context.report({ message: `Unknown key in agents/openai.yaml: "${path}"` });
      }
    }
  },
};
