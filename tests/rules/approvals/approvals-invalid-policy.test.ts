/**
 * Tests for approvals-invalid-policy rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/approvals/approvals-invalid-policy';

const ruleTester = new ClaudeLintRuleTester();
const filePath = '/repo/.claude/approvals.yml';

/** The starter policy from the policy file reference */
const STARTER_POLICY = `version: 1
mode: observe
rules:
  - purpose: "A change takes two people. When Claude's review passes, one is enough and Claude approves."
    paths: ["**"]
    verdict: { claude: comments, seats: 2 }
    override:
      - { if: "claude/code_review = pass", verdict: { claude: approves, seats: 1 } }
  - purpose: "A change to the review rules takes two people."
    paths: ["**/.claude/**"]
    nested: inherit
    verdict: { claude: comments, seats: 2 }
`;

/** The locals and use example from the policy file reference */
const LOCALS_POLICY = `version: 1
locals:
  payments_owner: { count: 1, from: [acme/payments, "!pr/authors"] }
  strict:
    verdict: { claude: comments, seats: [{ count: 2, from: humans }, "@payments_owner"] }
rules:
  - purpose: "The payments API takes two people, one of them a payments owner."
    paths: ["services/payments/api/**"]
    use: ["@strict"]
  - purpose: "Everything else takes two people."
    paths: ["**"]
    verdict: { claude: comments, seats: 2 }
`;

/** reuse, findings, advisory, and max_age from the reference */
const FULL_RULE_POLICY = `version: 1
run: parallel
rules:
  - purpose: "Everything takes one person, and reviews can carry over."
    paths: ["**", "!docs/**"]
    verdict: { claude: comments, seats: [{ count: 1, from: [humans, "!pr/authors"] }], max_age: 7d }
    advisory: [claude/code_review, repo/change_risk]
    reuse:
      seats: "claude/diff <= same_intent AND claude/code_review = pass"
    findings:
      resolution:
        claude/code_review: [acme/leads, "!pr/authors"]
  - purpose: "A release branch is blocked."
    paths: ["**"]
    if: "pr/base = 'release/**'"
    verdict: { claude: blocks }
`;

describe('approvals-invalid-policy', () => {
  it('should pass validation tests', async () => {
    await ruleTester.run('approvals-invalid-policy', rule, {
      valid: [
        { content: STARTER_POLICY, filePath },
        { content: LOCALS_POLICY, filePath },
        { content: FULL_RULE_POLICY, filePath },
        // .yaml is read where .yml is absent
        { content: STARTER_POLICY, filePath: '/repo/services/billing/.claude/approvals.yaml' },
        // Other YAML files are left alone
        { content: 'version: 2\nunknown: true\n', filePath: '/repo/.github/labeler.yml' },
      ],

      invalid: [
        // Unknown key, which Approvals refuses
        {
          content: STARTER_POLICY.replace('    nested: inherit', '    nested: inherit\n    owner: acme'),
          filePath,
          errors: [{ message: 'rules.1: Unrecognized key: "owner"' }],
        },
        // A misspelled paths key leaves the rule without paths
        {
          content: 'version: 1\nrules:\n  - purpose: "One person."\n    path: ["**"]\n    verdict: { claude: comments, seats: 1 }\n',
          filePath,
          errors: [{ message: 'Unrecognized key: "path"' }, { message: 'A rule needs paths' }],
        },
        // A verdict without seats, and one with seats beside blocks
        {
          content:
            'version: 1\nrules:\n' +
            '  - purpose: "No seats."\n    paths: ["**"]\n    verdict: { claude: comments }\n' +
            '  - purpose: "Seats with blocks."\n    paths: ["infra/**"]\n    verdict: { claude: blocks, seats: 1 }\n',
          filePath,
          errors: [
            { message: "rules.0.verdict.seats: A rule's verdict needs seats unless claude is blocks" },
            { message: 'rules.1.verdict.seats: seats is refused with claude: blocks' },
          ],
        },
        // A trailing slash, and a rule whose only pattern is an exclusion
        {
          content:
            'version: 1\nrules:\n' +
            '  - purpose: "Folder."\n    paths: ["infra/"]\n    verdict: { claude: comments, seats: 1 }\n' +
            '  - purpose: "Only exclusions."\n    paths: ["!docs/**"]\n    verdict: { claude: comments, seats: 1 }\n',
          filePath,
          errors: [
            { message: 'rules.0.paths: A pattern can\'t end with "/"' },
            { message: 'rules.1.paths: A rule needs at least one pattern without "!"' },
          ],
        },
        // Values outside their documented ranges
        {
          content:
            'version: 2\nmode: enforced\nrules:\n' +
            '  - purpose: "Too many seats."\n    paths: ["**"]\n    verdict: { claude: comments, seats: 17, max_age: 2w }\n',
          filePath,
          errors: [
            { message: 'version: Invalid input: expected 1' },
            { message: 'rules.0.verdict.seats' },
            { message: 'rules.0.verdict.max_age: Must be a whole number followed by s, m, h, or d' },
            { message: 'mode: Invalid option' },
          ],
        },
        // Not YAML
        {
          content: 'version: 1\nrules: [\n',
          filePath,
          errors: [{ message: 'Failed to parse YAML' }],
        },
      ],
    });
  });
});
