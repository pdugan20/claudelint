/**
 * Tests for approvals-invalid-classifier rule
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/approvals/approvals-invalid-classifier';

const ruleTester = new ClaudeLintRuleTester();
const filePath = '/repo/.claude/classifiers/change_risk/def.yml';

/** The example definition from the classifier reference */
const CHANGE_RISK = `version: 1
description: "How risky is this change to ship?"
model: opus
prompt: |
  Rate how risky this change is to ship.
  high: it touches sign-in, billing or a data migration.
  medium: it changes behavior a user can see.
  low: anything else.
  When two ratings fit, pick the higher.
outputs:
  risk: { type: ordinal, values: [low, medium, high] }
`;

describe('approvals-invalid-classifier', () => {
  let repo: string;
  let promptMdDefinition: string;

  beforeAll(() => {
    repo = mkdtempSync(join(tmpdir(), 'claudelint-classifier-'));
    const directory = join(repo, '.claude', 'classifiers', 'api_review');
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, 'prompt.md'), 'Does this change break the public API?\n');
    promptMdDefinition = join(directory, 'def.yml');
  });

  afterAll(() => {
    rmSync(repo, { recursive: true, force: true });
  });

  it('should pass validation tests', async () => {
    await ruleTester.run('approvals-invalid-classifier', rule, {
      valid: [
        { content: CHANGE_RISK, filePath },

        // inputs, tools, and budget
        {
          content:
            CHANGE_RISK +
            'inputs:\n  rigor: { values: [quick, thorough], merge: right, default: quick }\n' +
            'tools: [findings, code]\nbudget: { time: 300, cost: 5 }\n',
          filePath,
        },

        // numeric and criteria outputs
        {
          content:
            'version: 1\ndescription: "Breaking change?"\nmodel: sonnet\nprompt: "Is it breaking?"\n' +
            'outputs:\n  breaking: { type: criteria, values: ["yes", "no"] }\n' +
            '  score: { type: numeric, min: 0, max: 10 }\n',
          filePath,
        },

        // A prompt.md beside def.yml replaces the prompt key
        {
          content: 'version: 1\ndescription: "Breaking change?"\nmodel: opus\n',
          filePath: '',
        },

        // A def.yml outside .claude/classifiers/<name>/ is left alone
        { content: 'unknown: true\n', filePath: '/repo/tools/def.yml' },
      ].map((testCase) => (testCase.filePath === '' ? { ...testCase, filePath: promptMdDefinition } : testCase)),

      invalid: [
        // A node reused through a YAML alias
        {
          content:
            CHANGE_RISK + '  urgency: { type: ordinal, values: &levels [low, high] }\n  impact: { type: ordinal, values: *levels }\n',
          filePath,
          errors: [{ message: 'Classifier definition reuses a YAML node through an alias' }],
        },
        // Missing model
        {
          content: CHANGE_RISK.replace('model: opus\n', ''),
          filePath,
          errors: [{ message: 'model: Invalid input' }],
        },
        // Reserved output value and an output named severity
        {
          content:
            'version: 1\ndescription: "Risk"\nmodel: opus\nprompt: "Rate it."\noutputs:\n' +
            '  risk: { type: ordinal, values: [low, error, high] }\n' +
            '  severity: { type: numeric, min: 0, max: 3 }\n',
          filePath,
          errors: [
            { message: 'outputs.risk.values.1: An output value can\'t be true, false, error, incomplete, complete' },
            { message: "outputs.severity: An output can't be named severity" },
          ],
        },
        // An unknown tool and an input with neither values nor a range
        {
          content: CHANGE_RISK + 'tools: [findings, deploy]\ninputs:\n  rigor: { default: quick }\n',
          filePath,
          errors: [
            { message: 'inputs.rigor: An input needs values, or min and max' },
            { message: 'tools.1: Invalid option' },
          ],
        },
        // No prompt key and no prompt.md
        {
          content: 'version: 1\ndescription: "Risk"\nmodel: opus\n',
          filePath,
          errors: [{ message: 'Classifier has no prompt key and no prompt.md beside def.yml' }],
        },
      ],
    });
  });
});
