/**
 * Shared regex patterns and helper functions
 *
 * Centralized constants to prevent duplication across rule files.
 * All patterns are pure and stateless — safe to import from anywhere.
 *
 * Anti-pattern: Do not duplicate these patterns inline in rule files.
 * The rule-patterns check script enforces this.
 */

/**
 * Match environment variable placeholders: ${VAR_NAME}, ${VAR_NAME:-default}, or $VAR_NAME
 *
 * The `:-default` form is documented upstream and is not optional to support:
 *   "${VAR:-default}: expands to VAR if set, otherwise uses default" (docs-baseline/mcp.md:400)
 *
 * Omitting it made every url/path carrying a default look like a literal value rather than
 * a placeholder, so claudelint tried to parse `${API_BASE_URL:-https://api.example.com}/mcp`
 * -- from the docs' own example -- as a URL and reported it invalid. Callers use this to
 * SKIP values resolved at runtime, so a miss here is a false positive, not a missed bug.
 *
 * Use `containsEnvVar()` for boolean checks. Use the regex directly
 * only when you need match positions or capture groups.
 */
export const ENV_VAR_PLACEHOLDER_RE = /\$\{[A-Z_][A-Z0-9_]*(?::-[^}]*)?\}|\$[A-Z_][A-Z0-9_]*\b/;

/**
 * Full semantic versioning regex (major.minor.patch with optional pre-release and build metadata)
 *
 * Use `isValidSemver()` for boolean checks.
 */
export const SEMVER_RE =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

/**
 * Markdown heading at any level (1-6)
 *
 * Capture groups: [1] = hashes, [2] = heading text
 */
export const HEADING_RE = /^(#{1,6})\s+(.+)$/;

/**
 * Escape a string for safe use inside a RegExp constructor.
 *
 * @example
 * const pattern = new RegExp(`^\\s*${escapeRegExp(fieldName)}\\s*:`);
 */
export function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Check if a string contains environment variable placeholders.
 *
 * Matches both `${VAR_NAME}` and `$VAR_NAME` forms.
 * Use this instead of inlining the env var regex in rule files.
 */
export function containsEnvVar(value: string): boolean {
  return ENV_VAR_PLACEHOLDER_RE.test(value);
}

/**
 * Validate semantic versioning format.
 *
 * @returns true if the string is valid semver (e.g., "1.0.0", "2.1.3-beta.1+build.42")
 */
export function isValidSemver(version: string): boolean {
  return SEMVER_RE.test(version);
}

/** One version in a range: up to three parts, each a number or x, X or *. */
const RANGE_PART = '(?:[xX*]|0|[1-9]\\d*)';
/** A prerelease identifier: a number without leading zeros, or text with a non-digit. */
const RANGE_PRERELEASE_ID = '(?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*)';
const RANGE_VERSION_CORE =
  RANGE_PART +
  '(?:\\.' +
  RANGE_PART +
  '(?:\\.' +
  RANGE_PART +
  '(?:-' +
  RANGE_PRERELEASE_ID +
  '(?:\\.' +
  RANGE_PRERELEASE_ID +
  ')*)?(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?)?)?';
// node-semver accepts any run of "=" and "v" before a version, such as "^=2.1.0", ">= =2" or
// "v2", and also whitespace in that run at either end of a hyphen range, such as "v 2 - 3".
const RANGE_COMPARATOR_RE = new RegExp('^(?:<=?|>=?|~>?|\\^)?[=v]*' + RANGE_VERSION_CORE + '$');
// That run is limited to "=" then "v" before a complete version without "^" or "~": node-semver
// rejects "==2.1.0", ">==2.1.0" and "vv2.1.0" but accepts "=v2.1.0" and "^==2.1.0".
const RANGE_REPEATED_PREFIX_RE = /^[<>]?(?!=?v?\d)[=v]+\d+\.\d+\.\d+/;
const RANGE_HYPHEN_VERSION = '[=v\\s]*' + RANGE_VERSION_CORE;
const RANGE_HYPHEN_RE = new RegExp(
  '^' + RANGE_HYPHEN_VERSION + '\\s+-\\s+' + RANGE_HYPHEN_VERSION + '$'
);

/**
 * Validate a semver range in the node-semver grammar, as used by npm and by a plugin's
 * engines["claude-code"]: comparators such as ">=2.1.0", "^2.1", "~2.1.0" or "^=2.1.0",
 * x-ranges such as "2.x", hyphen ranges such as "2.1.0 - 2.3.0", and "||" alternatives. Like
 * node-semver, an empty range means any version.
 *
 * Whitespace after an operator is ignored, so "^ =2.1.0" and "~> = 2.1.0" both pass.
 * node-semver accepts some spaced forms and rejects others, such as "> = 2.1.0". This check
 * accepts all of them, so a range node-semver accepts is never reported.
 *
 * @see https://github.com/npm/node-semver#ranges
 */
export function isValidSemverRange(range: string): boolean {
  return range.split('||').every((alternative) => {
    const normalized = alternative
      .trim()
      // Like node-semver, "~>" followed by whitespace becomes "~": "~> >2" means "~>2".
      .replace(/~>?\s+/g, '~')
      .replace(/([<>=~^])\s+(?=[<>=~^v0-9xX*])/g, '$1');
    if (normalized === '' || RANGE_HYPHEN_RE.test(normalized)) {
      return true;
    }
    return normalized
      .split(/\s+/)
      .every(
        (comparator) =>
          RANGE_COMPARATOR_RE.test(comparator) && !RANGE_REPEATED_PREFIX_RE.test(comparator)
      );
  });
}

/**
 * Check if a matched @-reference is a real import path vs a decorator/tag.
 *
 * Real imports: `@./path/file.md`, `@path/to/file`, `@file.md`
 * Not imports: `@Injected`, `@param`, `@Component`
 *
 * The distinguisher: real imports contain a path separator (`/`) or
 * end with a file extension (`.` followed by 1-5 word characters).
 */
export function isImportPath(path: string): boolean {
  if (path.includes('/')) return true;
  if (/\.\w{1,5}$/.test(path)) return true;
  return false;
}
