import * as yaml from 'js-yaml';

// Keep the version 4 document model: YAML 1.2 scalars plus dates, binary data,
// merge keys, and the legacy collection representations used by existing callers.
const legacySetTag = yaml.defineMappingTag('tag:yaml.org,2002:set', {
  ...yaml.legacyMapTag,
  identify: () => false,
  addPair: (map, key, value) =>
    value === null ? yaml.legacyMapTag.addPair(map, key, value) : 'set values must be null',
});
const legacyIntTag = yaml.defineScalarTag('tag:yaml.org,2002:int', {
  ...yaml.intCoreTag,
  // Version 4 also resolved binary and signed base-prefixed integers implicitly.
  resolve: (source, _isExplicit, tagName) => yaml.intCoreTag.resolve(source, true, tagName),
});
const documentSchema = yaml.CORE_SCHEMA.withTags(
  legacyIntTag,
  yaml.timestampTag,
  yaml.binaryTag,
  yaml.mergeTag,
  yaml.omapTag,
  yaml.pairsTag,
  yaml.legacyMapTag,
  legacySetTag
);

/**
 * Load one document while preserving the established js-yaml 4 value semantics.
 */
export function loadYamlDocument(content: string): unknown {
  const documents = yaml.loadAll(content, { schema: documentSchema });
  if (documents.length > 1) {
    throw new yaml.YAMLException('expected a single document in the stream, but found more');
  }
  if (documents.length === 0) {
    // Empty streams were undefined; comment-only documents were null.
    return /^[ \r\n\ufeff]*$/.test(content) ? undefined : null;
  }
  return documents[0];
}

/**
 * Parse YAML string to object
 */
export function parseYaml<T = unknown>(content: string): T {
  try {
    return loadYamlDocument(content) as T;
  } catch (error) {
    throw new Error(
      `Failed to parse YAML: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error }
    );
  }
}

/**
 * Validate YAML syntax without parsing to object
 */
export function isValidYaml(content: string): boolean {
  try {
    loadYamlDocument(content);
    return true;
  } catch {
    return false;
  }
}

/**
 * Stringify object to YAML
 */
export function stringifyYaml(obj: unknown): string {
  return yaml.dump(obj);
}

/**
 * Load one YAML document from a file that may come from an untrusted pull request. The YAML
 * 1.2 core schema has no merge keys, so `<<: *anchor` is an ordinary key whose value is the
 * anchored node itself. Merge keys would copy the anchored map while parsing, and a chain of
 * them grows quadratically before any caller can check the result. Aliases stay shared
 * references that reusesYamlNode() finds without expanding them.
 */
export function parseUntrustedYaml<T = unknown>(content: string): T {
  try {
    const documents = yaml.loadAll(content, { schema: yaml.CORE_SCHEMA });
    if (documents.length > 1) {
      throw new yaml.YAMLException('expected a single document in the stream, but found more');
    }
    return documents[0] as T;
  } catch (error) {
    throw new Error(
      `Failed to parse YAML: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error }
    );
  }
}

/**
 * Whether a parsed YAML value reaches the same object or array more than once. js-yaml
 * resolves an alias to the anchored node itself, so this is how an alias shows after parsing.
 * Validating such a value can repeat work for every reference, so check this first on files
 * that may come from untrusted pull requests. Each node is visited once.
 */
export function reusesYamlNode(value: unknown, seen: Set<object> = new Set()): boolean {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  if (seen.has(value)) {
    return true;
  }
  seen.add(value);
  return Object.values(value).some((child) => reusesYamlNode(child, seen));
}

/** Locate a key and its value together so diagnostics and fixes use the same mapping. */
function yamlField(source: string, field: string) {
  const events = yaml.parseEvents(source, {});
  if (events[1]?.type !== yaml.EVENT_MAPPING) return;
  let depth = 0;
  let key = true;
  let offset: number | undefined;
  for (const event of events) {
    if (event.type === yaml.EVENT_POP) {
      depth--;
      continue;
    }
    // The document and root mapping are the only two enclosing nodes of a field.
    if (depth === 2) {
      if (key) {
        offset =
          event.type === yaml.EVENT_SCALAR && yaml.getScalarValue(source, event) === field
            ? event.valueStart
            : undefined;
      } else if (offset !== undefined) {
        return { offset, value: event };
      }
      key = !key;
    }
    if (event.type !== yaml.EVENT_SCALAR && event.type !== yaml.EVENT_ALIAS) depth++;
  }
  return;
}

/** Source offset of a top-level key, including keys written as quoted scalars. */
export function yamlKeyOffset(source: string, field: string): number | undefined {
  try {
    return yamlField(source, field)?.offset;
  } catch {
    // Malformed YAML has its own diagnostic. Locations are best effort.
    return undefined;
  }
}

/** Replace the contents of a simple, unanchored scalar without changing its quoting. */
export function yamlScalarEdit(source: string, field: string, replacement: string) {
  const event = yamlField(source, field)?.value;
  if (event?.type !== yaml.EVENT_SCALAR || event.anchorStart >= 0) return;
  const { valueStart: start, valueEnd: end, style } = event;
  if (style === yaml.SCALAR_STYLE_DOUBLE_QUOTED) {
    return { start, end, text: JSON.stringify(replacement).slice(1, -1) };
  }
  if (style === yaml.SCALAR_STYLE_SINGLE_QUOTED) {
    return { start, end, text: replacement.replace(/'/g, "''") };
  }
  if (style === yaml.SCALAR_STYLE_PLAIN) {
    const plain =
      /^[a-zA-Z0-9_-]+$/.test(replacement) && loadYamlDocument(replacement) === replacement;
    return { start, end, text: plain ? replacement : JSON.stringify(replacement) };
  }
  return;
}
