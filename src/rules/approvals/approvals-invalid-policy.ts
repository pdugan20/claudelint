/**
 * Rule: approvals-invalid-policy
 *
 * Validates Claude Approvals policy files (.claude/approvals.yml) against the documented keys.
 * Authority: docs-baseline/approvals-policy.md ("Approvals refuses a file that has an unknown key").
 */

import { Buffer } from 'buffer';
import { basename } from 'path';
import { Rule } from '../../types/rule';
import { ApprovalsPolicySchema } from '../../schemas/approvals.schema';
import { parseUntrustedYaml, reusesYamlNode } from '../../utils/formats/yaml';

/** "Keep each file within these limits, or Approvals refuses it": one policy file, 448 KiB */
const MAX_POLICY_BYTES = 448 * 1024;

/**
 * Reports policy file content that Claude Approvals refuses
 */
export const rule: Rule = {
  meta: {
    id: 'approvals-invalid-policy',
    name: 'Approvals Invalid Policy',
    description: '.claude/approvals.yml must match the Claude Approvals policy format',
    category: 'Approvals',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.12.0',
    docUrl: 'https://claudelint.com/rules/approvals/approvals-invalid-policy',
    docs: {
      recommended: true,
      summary:
        'Errors when a Claude Approvals policy file has an unknown key, a missing required key, or a value outside its documented range.',
      rationale:
        'Claude Approvals refuses a policy file it cannot read, and the **Claude Approvals** check then fails or applies the earlier rules.',
      details:
        'Claude Approvals rejects unknown keys, missing requirements and out-of-range values ' +
        'in `.claude/approvals.yml`. claudelint checks policy structure and limits, including ' +
        'the 448 KiB file limit.\n\n' +
        'Local `"@name"` references and keys inherited through `use` are allowed. Conditions ' +
        'are checked only for type and length. A YAML alias that reuses a node stops further ' +
        'validation.',
      examples: {
        incorrect: [
          {
            description: 'A misspelled key and a verdict without seats',
            code:
              'version: 1\n' +
              'rules:\n' +
              '  - purpose: "A change takes two people."\n' +
              '    path: ["**"]\n' +
              '    verdict: { claude: comments }',
            language: 'yaml',
          },
        ],
        correct: [
          {
            description: 'A rule that asks for two people',
            code:
              'version: 1\n' +
              'rules:\n' +
              '  - purpose: "A change takes two people."\n' +
              '    paths: ["**"]\n' +
              '    verdict: { claude: comments, seats: 2 }',
            language: 'yaml',
          },
        ],
      },
      howToFix:
        'Correct the key or value named in the message, using the ' +
        '[policy file reference](https://code.claude.com/docs/en/approvals-policy).',
      relatedRules: ['approvals-invalid-classifier'],
    },
  },

  validate: (context) => {
    const { filePath, fileContent } = context;
    if (!['approvals.yml', 'approvals.yaml'].includes(basename(filePath))) return;

    const size = Buffer.byteLength(fileContent, 'utf8');
    if (size > MAX_POLICY_BYTES) {
      context.report({ message: `Policy file exceeds 448 KiB (${size} bytes)` });
      return;
    }

    let policy: unknown;
    try {
      policy = parseUntrustedYaml(fileContent);
    } catch (error) {
      context.report({ message: error instanceof Error ? error.message : String(error) });
      return;
    }

    if (reusesYamlNode(policy)) {
      context.report({ message: 'Policy file reuses a YAML node through an alias' });
      return;
    }

    const result = ApprovalsPolicySchema.safeParse(policy);
    if (result.success) return;
    for (const issue of result.error.issues) {
      const path = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
      context.report({ message: `${path}${issue.message}` });
    }
  },
};
