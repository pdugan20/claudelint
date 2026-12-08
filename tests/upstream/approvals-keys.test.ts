/**
 * Claude Approvals key conformance.
 *
 * The approvals schemas validate YAML, so they have no SCHEMA_REGISTRY entry for
 * schema-keys.test.ts to bind. Check each modeled object against the key table that
 * documents it, in both directions, so a key added or removed upstream fails here.
 */

import { readFileSync } from 'fs';
import { join } from 'path';
import {
  ApprovalsOverrideSchema,
  ApprovalsPolicySchema,
  ApprovalsRuleSchema,
  ApprovalsVerdictSchema,
  ClassifierDefinitionSchema,
} from '../../src/schemas/approvals.schema';
import { keyDifferences, tableKeys } from '../../scripts/upstream/schema-keys';

const baseline = join(__dirname, '../../docs-baseline');
const doc = (page: string) => readFileSync(join(baseline, `${page}.md`), 'utf8');

const bindings: Array<[string, string[], string[]]> = [
  [
    'policy top-level keys',
    tableKeys(doc('approvals-policy'), [{ heading: 'Top-level keys', min: 6 }]),
    Object.keys(ApprovalsPolicySchema.shape),
  ],
  [
    'policy rule keys',
    tableKeys(doc('approvals-policy'), [{ heading: 'Rule keys', min: 12 }]),
    Object.keys(ApprovalsRuleSchema.shape),
  ],
  [
    'verdict fields',
    tableKeys(doc('approvals-policy'), [{ heading: '`verdict`', min: 3 }]),
    Object.keys(ApprovalsVerdictSchema.shape),
  ],
  [
    'override keys',
    tableKeys(doc('approvals-policy'), [{ heading: '`override`', min: 6 }]),
    Object.keys(ApprovalsOverrideSchema.shape),
  ],
  [
    'classifier definition keys',
    tableKeys(doc('approvals-classifiers'), [{ heading: 'Classifier definition file keys', min: 8 }]),
    Object.keys(ClassifierDefinitionSchema.shape),
  ],
];

describe('Claude Approvals key conformance', () => {
  it.each(bindings)('%s match the documentation in both directions', (_name, documented, modeled) => {
    expect(keyDifferences(documented, modeled)).toEqual({ missing: [], undocumented: [] });
  });
});
