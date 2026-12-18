/**
 * Dotted key paths a Zod schema models, such as `dependencies.tools.*.type`. List items and
 * record values appear as `*`.
 */

import { z } from 'zod';

type JsonSchema = { [key: string]: unknown };

/** Explicit properties only. A loose record does not count as modeling its unknown keys. */
export function schemaKeyPaths(schema: z.ZodType): Set<string> {
  const root = z.toJSONSchema(schema, { unrepresentable: 'any' }) as JsonSchema;
  const paths = new Set<string>();
  function visit(node: unknown, prefix: string, stack: Set<unknown>): void {
    if (!node || typeof node !== 'object' || stack.has(node)) return;
    const current = node as JsonSchema;
    const next = new Set(stack).add(node);
    if (typeof current.$ref === 'string' && current.$ref.startsWith('#/')) {
      let ref: unknown = root;
      for (const segment of current.$ref.slice(2).split('/')) {
        ref = (ref as JsonSchema)?.[segment.replace(/~1/g, '/').replace(/~0/g, '~')];
      }
      visit(ref, prefix, next);
    }
    for (const [key, value] of Object.entries((current.properties ?? {}) as JsonSchema)) {
      paths.add(prefix + key);
      visit(value, prefix + key + '.', next);
    }
    for (const union of ['anyOf', 'oneOf', 'allOf']) {
      for (const alternative of (current[union] ?? []) as unknown[])
        visit(alternative, prefix, next);
    }
    visit(current.items, prefix + '*.', next);
    visit(current.additionalProperties, prefix + '*.', next);
  }
  visit(root, '', new Set());
  return paths;
}
