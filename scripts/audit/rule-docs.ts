/** Audit the fields used by the page template, independent of Markdown layout. */
import type { RuleMetadata } from '../../src/types/rule';

export function auditRuleDocs(meta: RuleMetadata) {
  const errors: string[] = [];
  const warnings: string[] = [];
  const { docs, description } = meta;
  if (!description?.trim()) errors.push('Missing description');
  else if ([...description].length > 100 || /[\r\n]/.test(description)) {
    errors.push('Use a single-line description of at most 100 characters');
  }
  if (!docs) return { errors: [...errors, 'Missing docs'], warnings };

  for (const field of ['summary', 'rationale', 'details', 'howToFix'] as const) {
    if (!docs[field]?.trim()) errors.push(`Missing docs.${field}`);
  }
  if (!docs.relatedRules?.length) errors.push('Missing docs.relatedRules');

  for (const [field, limit] of [
    ['details', 80],
    ['howToFix', 50],
  ] as const) {
    const count = docs[field]?.match(/\S+/g)?.length ?? 0;
    if (count > limit) warnings.push(`docs.${field} has ${count} words (target ${limit})`);
  }

  // Deprecated IDs have migration guidance but no behavior to demonstrate.
  for (const kind of ['incorrect', 'correct'] as const) {
    const samples = docs.examples?.[kind];
    if (!Array.isArray(samples) || (!meta.deprecated && !samples.length)) {
      errors.push(`Missing docs.examples.${kind}`);
      continue;
    }
    if (samples.length > 2) warnings.push(`${samples.length} ${kind} examples (target 2)`);
    for (const [index, sample] of samples.entries()) {
      if (!sample.description?.trim() || !sample.code?.trim()) {
        errors.push(`docs.examples.${kind}[${index}] needs a description and code`);
      }
    }
  }
  return { errors, warnings };
}
