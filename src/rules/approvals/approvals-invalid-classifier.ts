/**
 * Rule: approvals-invalid-classifier
 *
 * Validates Claude Approvals classifier definitions (.claude/classifiers/<name>/def.yml).
 * Authority: docs-baseline/approvals-classifiers.md, "Classifier definition file keys".
 */

import { Buffer } from 'buffer';
import { existsSync } from 'fs';
import { basename, dirname, join } from 'path';
import { Rule } from '../../types/rule';
import { ClassifierDefinitionSchema } from '../../schemas/approvals.schema';
import { parseUntrustedYaml, reusesYamlNode } from '../../utils/formats/yaml';
import { isObject } from '../../utils/type-guards';

/** "Write a classifier's definition in def.yml, which can be up to 64 KiB" */
const MAX_DEFINITION_BYTES = 64 * 1024;

/**
 * Reports classifier definitions that Claude Approvals can't load
 */
export const rule: Rule = {
  meta: {
    id: 'approvals-invalid-classifier',
    name: 'Approvals Invalid Classifier',
    description: 'Classifier def.yml must match the Claude Approvals definition format',
    category: 'Approvals',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.12.0',
    docUrl: 'https://claudelint.com/rules/approvals/approvals-invalid-classifier',
    docs: {
      recommended: true,
      summary:
        'Errors when a Claude Approvals classifier definition is missing a required key, has no prompt, or uses an invalid output, input, or tool.',
      rationale:
        'A classifier that fails to load gives no answer, so every rule that reads it falls back ' +
        'to its strict verdict or fails the **Claude Approvals** check.',
      details:
        'A custom classifier lives in `.claude/classifiers/<name>/def.yml`. This rule checks the ' +
        'definition against the ' +
        '[classifier reference](https://code.claude.com/docs/en/approvals-classifiers#classifier-definition-file-keys): ' +
        'the required `version`, `description`, and `model`, a `prompt` key or a `prompt.md` ' +
        'beside `def.yml`, output names and values, input ranges and `merge` values, the ' +
        '`tools` entries, and `budget`. It also checks the 64 KiB size limit. A definition that ' +
        'reuses a node through a YAML anchor and alias is reported without further checks.',
      examples: {
        incorrect: [
          {
            description: 'A definition with no model and a reserved output value',
            code:
              'version: 1\n' +
              'description: "How risky is this change to ship?"\n' +
              'prompt: "Rate how risky this change is."\n' +
              'outputs:\n' +
              '  risk: { type: ordinal, values: [low, error, high] }',
            language: 'yaml',
          },
        ],
        correct: [
          {
            description: 'The documented change_risk classifier',
            code:
              'version: 1\n' +
              'description: "How risky is this change to ship?"\n' +
              'model: opus\n' +
              'prompt: "Rate how risky this change is to ship."\n' +
              'outputs:\n' +
              '  risk: { type: ordinal, values: [low, medium, high] }',
            language: 'yaml',
          },
        ],
      },
      howToFix:
        'Correct the key or value named in the message, using the ' +
        '[classifier reference](https://code.claude.com/docs/en/approvals-classifiers#classifier-definition-file-keys).',
      relatedRules: ['approvals-invalid-policy'],
    },
  },

  validate: (context) => {
    const { filePath, fileContent } = context;
    if (
      basename(filePath) !== 'def.yml' ||
      basename(dirname(dirname(filePath))) !== 'classifiers'
    ) {
      return;
    }

    const size = Buffer.byteLength(fileContent, 'utf8');
    if (size > MAX_DEFINITION_BYTES) {
      context.report({ message: `Classifier definition exceeds 64 KiB (${size} bytes)` });
      return;
    }

    let definition: unknown;
    try {
      definition = parseUntrustedYaml(fileContent);
    } catch (error) {
      context.report({ message: error instanceof Error ? error.message : String(error) });
      return;
    }

    if (reusesYamlNode(definition)) {
      context.report({ message: 'Classifier definition reuses a YAML node through an alias' });
      return;
    }

    const result = ClassifierDefinitionSchema.safeParse(definition);
    if (!result.success) {
      for (const issue of result.error.issues) {
        const path = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
        context.report({ message: `${path}${issue.message}` });
      }
    }

    const hasPrompt = isObject(definition) && definition.prompt !== undefined;
    context.dependsOn?.(join(dirname(filePath), 'prompt.md'));
    if (!hasPrompt && !existsSync(join(dirname(filePath), 'prompt.md'))) {
      context.report({ message: 'Classifier has no prompt key and no prompt.md beside def.yml' });
    }
  },
};
