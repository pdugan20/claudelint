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
  - purpose: "Docs findings can be resolved by anyone."
    paths: ["docs/**"]
    findings:
      resolution:
        - { if: true, from: humans }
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
        {
          content: STARTER_POLICY.replace('mode: observe', 'nested: bypass')
            .replace('nested: inherit', 'nested: bypass')
            .replace('["**"]', '["org:**", "!org:sandbox/**"]'),
          filePath,
        },
        { content: LOCALS_POLICY, filePath },
        { content: FULL_RULE_POLICY, filePath },
        // A rule that copies a verdict with use and replaces only seats
        {
          content:
            'version: 1\nlocals:\n  strict:\n    verdict: { claude: comments, seats: 2 }\nrules:\n' +
            '  - purpose: "One person here."\n    paths: ["docs/**"]\n    use: ["@strict"]\n    verdict: { seats: 1 }\n',
          filePath,
        },
        // A local from a parent policy file can't be resolved here, so its verdict isn't checked
        {
          content:
            'version: 1\nrules:\n  - purpose: "Parent local."\n    paths: ["**"]\n    use: ["@from_parent"]\n    verdict: { seats: 1 }\n',
          filePath: '/repo/services/billing/.claude/approvals.yml',
        },
        // An override can take its verdict from a local
        {
          content:
            'version: 1\nlocals:\n  relaxed:\n    verdict: { seats: 1 }\nrules:\n' +
            '  - purpose: "Two people, one after a passing review."\n    paths: ["**"]\n    verdict: { claude: comments, seats: 2 }\n' +
            '    override:\n      - { if: "claude/code_review = pass", use: ["@relaxed"] }\n',
          filePath,
        },
        // max_age at both documented bounds
        {
          content:
            'version: 1\nrules:\n' +
            '  - purpose: "Short."\n    paths: ["**"]\n    verdict: { claude: comments, seats: 1, max_age: 1m }\n' +
            '  - purpose: "Long."\n    paths: ["docs/**"]\n    verdict: { claude: comments, seats: 1, max_age: 83d }\n',
          filePath,
        },
        // A rule's own paths replace a local's, so the local's paths aren't what applies
        {
          content:
            'version: 1\nlocals:\n  scope:\n    paths: ["infra/"]\n    verdict: { claude: comments, seats: 1 }\nrules:\n' +
            '  - purpose: "Own paths."\n    paths: ["infra/**"]\n    use: ["@scope"]\n',
          filePath,
        },
        // .yaml is read where .yml is absent
        { content: STARTER_POLICY, filePath: '/repo/services/billing/.claude/approvals.yaml' },
        // Other YAML files are left alone
        { content: 'version: 2\nunknown: true\n', filePath: '/repo/.github/labeler.yml' },
      ],

      invalid: [
        {
          content: STARTER_POLICY.replace('nested: inherit', 'nested: unknown'),
          filePath,
          errors: [{ message: 'rules.1.nested' }],
        },
        // Unknown key, which Approvals refuses
        {
          content: STARTER_POLICY.replace(
            '    nested: inherit',
            '    nested: inherit\n    owner: acme'
          ),
          filePath,
          errors: [{ message: 'rules.1: Unrecognized key: "owner"' }],
        },
        // A misspelled paths key leaves the rule without paths
        {
          content:
            'version: 1\nrules:\n  - purpose: "One person."\n    path: ["**"]\n    verdict: { claude: comments, seats: 1 }\n',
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
            {
              message:
                "rules.0.verdict.seats: A rule's verdict needs seats unless claude is blocks",
            },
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
            {
              message: 'rules.0.verdict.max_age: Must be a whole number followed by s, m, h, or d',
            },
            { message: 'mode: Invalid option' },
          ],
        },
        // max_age outside 1m to 83d
        {
          content:
            'version: 1\nrules:\n' +
            '  - purpose: "Too short."\n    paths: ["**"]\n    verdict: { claude: comments, seats: 1, max_age: 30s }\n' +
            '  - purpose: "Too long."\n    paths: ["docs/**"]\n    verdict: { claude: comments, seats: 1, max_age: 84d }\n',
          filePath,
          errors: [
            { message: 'rules.0.verdict.max_age: Must be from 1m to 83d' },
            { message: 'rules.1.verdict.max_age: Must be from 1m to 83d' },
          ],
        },
        // A copied verdict that still lacks seats after the merge
        {
          content:
            'version: 1\nlocals:\n  reviewers:\n    verdict: { claude: comments }\nrules:\n' +
            '  - purpose: "No seats anywhere."\n    paths: ["**"]\n    use: ["@reviewers"]\n',
          filePath,
          errors: [
            {
              message:
                "rules.0.verdict.seats: A rule's verdict needs seats unless claude is blocks",
            },
          ],
        },
        // A node reused through a YAML alias, which can multiply validation work
        {
          content:
            'version: 1\nrules:\n' +
            '  - purpose: "One."\n    paths: &all ["**"]\n    verdict: { claude: comments, seats: 1 }\n' +
            '  - purpose: "Two."\n    paths: *all\n    verdict: { claude: comments, seats: 2 }\n',
          filePath,
          errors: [{ message: 'Policy file reuses a YAML node through an alias' }],
        },
        // Locals are checked by how rules use them: a copied verdict and a whole verdict
        {
          content:
            'version: 1\nlocals:\n  strict:\n    verdict: { claude: comments, seats: 99 }\n  review:\n    claude: maybe\n    seats: 1\nrules:\n' +
            '  - purpose: "Copied."\n    paths: ["**"]\n    use: ["@strict"]\n' +
            '  - purpose: "Whole verdict."\n    paths: ["docs/**"]\n    verdict: "@review"\n',
          filePath,
          errors: [
            { message: 'locals.strict.verdict.seats' },
            { message: 'locals.review.claude: Invalid option' },
          ],
        },
        // A merge key copies a node during parsing, so it's caught as the alias it uses
        {
          content:
            'version: 1\nlocals:\n  base: &base { claude: comments, seats: 1 }\n  copy: { <<: *base, max_age: 1d }\nrules:\n' +
            '  - purpose: "One."\n    paths: ["**"]\n    verdict: { claude: comments, seats: 1 }\n',
          filePath,
          errors: [{ message: 'Policy file reuses a YAML node through an alias' }],
        },
        // Keys copied with use are checked after the copy, and an empty use copies nothing
        {
          content:
            'version: 1\nlocals:\n  strict:\n    verdict: { claude: comments, seats: 2 }\nrules:\n' +
            '  - purpose: "No paths anywhere."\n    use: ["@strict"]\n' +
            '  - purpose: "Empty use."\n    paths: ["docs/**"]\n    use: []\n',
          filePath,
          errors: [
            { message: 'rules.1: A rule needs at least one of verdict, advisory, or findings' },
            { message: 'rules.0.paths: A rule needs paths' },
          ],
        },
        {
          content:
            'version: 1\nlocals:\n  strict:\n    verdict: { claude: comments, seats: 2 }\nrules:\n' +
            '  - purpose: "No paths anywhere."\n    use: ["@strict"]\n',
          filePath,
          errors: [{ message: 'rules.0.paths: A rule needs paths' }],
        },
        // Paths copied from a local get the same pattern checks
        {
          content:
            'version: 1\nlocals:\n  scope:\n    paths: ["infra/"]\nrules:\n' +
            '  - purpose: "Copied paths."\n    use: ["@scope"]\n    verdict: { claude: comments, seats: 1 }\n',
          filePath,
          errors: [{ message: 'rules.0.paths: A pattern can\'t end with "/"' }],
        },
        // An override needs verdict, reuse, or findings after use copies keys
        {
          content:
            'version: 1\nlocals:\n  scope:\n    paths: ["docs/**"]\nrules:\n' +
            '  - purpose: "Overrides that change nothing."\n    paths: ["**"]\n    verdict: { claude: comments, seats: 2 }\n' +
            '    override:\n      - { if: true, use: [] }\n      - { if: true, use: ["@scope"] }\n',
          filePath,
          errors: [
            {
              message:
                'rules.0.override.0: An override needs at least one of verdict, reuse, or findings',
            },
            {
              message:
                'rules.0.override.1: An override needs at least one of verdict, reuse, or findings',
            },
          ],
        },
        // Overrides copied from a local count toward the file's 128
        {
          content:
            'version: 1\nlocals:\n  reviewed:\n    override:\n' +
            '      - { if: "claude/code_review = pass", verdict: { seats: 1 } }\n'.repeat(16) +
            'rules:\n' +
            Array.from(
              { length: 9 },
              (_, index) =>
                `  - purpose: "Rule ${index}."\n    paths: ["**"]\n    use: ["@reviewed"]\n    verdict: { claude: comments, seats: 2 }\n`
            ).join(''),
          filePath,
          errors: [{ message: 'A file can have at most 128 overrides, not 144' }],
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
