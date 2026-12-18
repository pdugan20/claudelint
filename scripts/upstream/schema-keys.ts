/** Scoped documentation tables and JSON Schema paths used by conformance checks. */
import { schemaKeyPaths } from '../../src/utils/formats/schema-paths';

export interface TableBinding {
  heading: string;
  parent?: string;
  prefix?: string;
  min: number;
}

/** Headings inside code examples never change a table's scope. */
export function tableKeys(markdown: string, bindings: TableBinding[]): string[] {
  const found = bindings.map(() => new Set<string>());
  let heading = '';
  const ancestors: string[] = [];
  let fieldTable = false;
  let fence: string | undefined;
  const normalized = markdown.replace(
    /<h([1-6])[^>]*>\s*([^<]+?)\s*<\/h\1>/g,
    (_, level: string, text: string) => '#'.repeat(Number(level)) + ' ' + text.trim()
  );
  for (const line of normalized.split('\n')) {
    const delimiter = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (delimiter) {
      fieldTable = false;
      if (!fence) fence = delimiter;
      else if (delimiter[0] === fence[0] && delimiter.length >= fence.length) fence = undefined;
      continue;
    }
    if (fence) continue;
    const title = /^(#{1,6})\s+(.+?)\s*$/.exec(line);
    if (title) {
      heading = title[2];
      ancestors.length = title[1].length - 1;
      ancestors.push(heading);
    }
    if (!line.startsWith('|')) fieldTable = false;
    if (/^\|\s*[A-Za-z][^|]*\|/.test(line))
      fieldTable = /^\|\s*(Field|Key|Frontmatter)\s*\|/i.test(line);
    if (!fieldTable) continue;
    const cell = line.split('|')[1] ?? '';
    const keys = [...cell.matchAll(/`([$A-Za-z][A-Za-z0-9_.$-]*)`/g)].map((match) => match[1]);
    if (!keys.length) continue;
    bindings.forEach((binding, i) => {
      if (
        heading === binding.heading &&
        (!binding.parent || ancestors.slice(0, -1).includes(binding.parent))
      )
        keys.forEach((key) => found[i].add((binding.prefix ?? '') + key));
    });
  }
  bindings.forEach((binding, i) => {
    if (found[i].size < binding.min) {
      throw new Error(
        `Schema-key guard: ${binding.heading} yielded ${found[i].size} fields (floor ${binding.min}); fix extraction, never lower the guard.`
      );
    }
  });
  return [...new Set(found.flatMap((keys) => [...keys]))].sort();
}

/** Explicit properties only. A loose record does not count as modeling its unknown keys. */
export const schemaPaths = schemaKeyPaths;

export function keyDifferences(
  documented: Iterable<string>,
  modeled: Iterable<string>,
  extensions: Record<string, string> = {}
): { missing: string[]; undocumented: string[] } {
  const docs = new Set(documented);
  const code = new Set(modeled);
  return {
    missing: [...docs].filter((key) => !code.has(key)).sort(),
    undocumented: [...code].filter((key) => !docs.has(key) && !extensions[key]).sort(),
  };
}
