import { auditRuleDocs } from '../../scripts/audit/rule-docs';
import { missingCases } from '../../scripts/check/rule-coverage';
import { rule } from '../../src/rules/agents/agent-hooks';

describe('rule documentation standards', () => {
  const docs = rule.meta.docs!;
  const sample = docs.examples.correct[0];
  const words = (count: number) => Array(count).fill('word').join(' ');

  it('accepts the inclusive limits', () => {
    const result = auditRuleDocs({
      ...rule.meta,
      description: 'x'.repeat(100),
      docs: { ...docs, details: words(80), howToFix: words(50) },
    });
    expect(result).toEqual({ errors: [], warnings: [] });
  });

  it('separates blocking requirements from editorial warnings', () => {
    const result = auditRuleDocs({
      ...rule.meta,
      description: 'x'.repeat(101),
      docs: {
        ...docs,
        details: words(81),
        howToFix: words(51),
        summary: ' ',
        relatedRules: [],
        examples: { incorrect: [], correct: [sample, sample, sample] },
      },
    });
    expect(result.errors).toEqual([
      expect.stringContaining('100'),
      'Missing docs.summary',
      'Missing docs.relatedRules',
      'Missing docs.examples.incorrect',
    ]);
    expect(result.warnings).toHaveLength(3);
  });

  it('requires real examples only for active rules', () => {
    const meta = { ...rule.meta, docs: { ...docs, examples: { correct: [], incorrect: [] } } };
    expect(auditRuleDocs(meta).errors).toHaveLength(2);
    expect(auditRuleDocs({ ...meta, deprecated: true }).errors).toEqual([]);
  });

  it('combines test cases across runs without counting comments or unrelated arrays', () => {
    const source = `
      // invalid: [{content: 'broken'}]
      tester.run('other', rule, {invalid:[sample]});
      tester.run('agent-hooks', rule, {valid:[sample],invalid:[]});
    `;
    expect(missingCases(source, 'agent-hooks')).toEqual(['invalid']);
    expect(
      missingCases(source + 'tester.run(rule.meta.id,rule,{invalid:[sample]});', 'agent-hooks')
    ).toEqual([]);
  });
});
