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
        'A policy file, `.claude/approvals.yml`, tells Claude Approvals who has to approve a pull ' +
        'request. This rule parses the file and checks it against the ' +
        '[policy file reference](https://code.claude.com/docs/en/approvals-policy): the top-level ' +
        'and rule keys, `verdict`, `override`, `findings`, and `reuse` shapes, the `mode`, ' +
        '`nested`, and `run` values, and the documented limits on file size, rules, overrides, ' +
        'patterns, and seats. The file or a rule can set `nested` to `overwrite`, `inherit`, or ' +
        '`bypass`. Unknown keys are errors, because Approvals refuses them. Values ' +
        'written as `"@name"` locals, and keys a rule copies with `use`, are accepted. Conditions ' +
        'are checked for type and length only. A file that reuses a node through a YAML anchor and ' +
        'alias is reported without further checks, because Approvals warns about aliases and they ' +
        'can multiply the work of checking the file.',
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
