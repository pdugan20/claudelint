/**
 * Rule: skill-openai-yaml-invalid
 *
 * Validates a skill's agents/openai.yaml, which ChatGPT and Codex read for the skill's
 * display name, icons, invocation policy and tool dependencies.
 *
 * Source: https://learn.chatgpt.com/docs/build-skills ("Optional metadata").
 */

import { Rule, RuleContext } from '../../types/rule';
import { dirname, resolve } from 'path';
import { existsSync } from 'fs';
import { parseUntrustedYaml, reusesYamlNode } from '../../utils/formats/yaml';
import {
  CodexSkillMetadataSchema,
  isCodexSkillMetadataPath,
} from '../../schemas/codex-skill-metadata.schema';

const ICON_FIELDS = ['icon_small', 'icon_large'] as const;

export const rule: Rule = {
  meta: {
    id: 'skill-openai-yaml-invalid',
    name: 'Skill openai.yaml Invalid',
    description: "A skill's agents/openai.yaml is invalid",
    category: 'Skills',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.14.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-openai-yaml-invalid',
    docs: {
      recommended: true,
      summary:
        "Errors when a skill's agents/openai.yaml isn't valid YAML, has a field of the wrong type, or points to a missing icon.",
      rationale:
        'ChatGPT and Codex read agents/openai.yaml for how a skill appears and when it may run; an invalid file loses those settings.',
      details:
        'ChatGPT and Codex read `agents/openai.yaml` for display settings, invocation policy ' +
        'and tool dependencies. Use one YAML document with string interface values, a boolean ' +
        '`policy.allow_implicit_invocation` and a list for `dependencies.tools`.\n\n' +
        'Local `icon_small` and `icon_large` paths must exist relative to the skill folder. ' +
        'This check runs regardless of `targets`.',
      examples: {
        incorrect: [
          {
            description: 'A string where Codex expects a boolean',
            code: 'policy:\n  allow_implicit_invocation: "no"',
            language: 'yaml',
          },
          {
            description: 'An icon file that does not exist',
            code: 'interface:\n  icon_small: "./assets/missing.svg"',
            language: 'yaml',
          },
        ],
        correct: [
          {
            description: 'Display metadata, an invocation policy and an MCP dependency',
            code:
              'interface:\n' +
              '  display_name: "Release notes"\n' +
              '  short_description: "Drafts release notes from merged PRs"\n' +
              'policy:\n' +
              '  allow_implicit_invocation: false\n' +
              'dependencies:\n' +
              '  tools:\n' +
              '    - type: "mcp"\n' +
              '      value: "github"',
            language: 'yaml',
          },
        ],
      },
      howToFix:
        'Correct the reported field, using `true` or `false` for the invocation policy. Check ' +
        'icon paths from the skill folder, such as `./assets/small-logo.svg`.',
      relatedRules: ['skill-openai-yaml-unknown-keys'],
      furtherReading: [
        {
          title: 'Codex: Build skills, optional metadata',
          url: 'https://learn.chatgpt.com/docs/build-skills',
        },
      ],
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
    } catch (error) {
      context.report({
        message: `Invalid YAML: ${error instanceof Error ? error.message.split('\n')[0] : String(error)}`,
      });
      return;
    }
    if (parsed === undefined || parsed === null) {
      return;
    }
    if (reusesYamlNode(parsed)) {
      context.report({ message: 'YAML aliases are not supported in agents/openai.yaml' });
      return;
    }

    const result = CodexSkillMetadataSchema.safeParse(parsed);
    if (!result.success) {
      for (const issue of result.error.issues) {
        const path = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
        context.report({ message: `${path}${issue.message}` });
      }
      return;
    }

    const skillDir = dirname(dirname(filePath));
    for (const field of ICON_FIELDS) {
      const icon = result.data.interface?.[field];
      if (icon && !/^[a-z]+:/i.test(icon)) {
        context.dependsOn?.(resolve(skillDir, icon));
      }
      if (icon && !/^[a-z]+:/i.test(icon) && !existsSync(resolve(skillDir, icon))) {
        context.report({ message: `interface.${field} points to a missing file: ${icon}` });
      }
    }
  },
};
