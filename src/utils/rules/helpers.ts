/**
 * Helper utilities for custom rules
 *
 * Provides commonly-needed functions for validating files,
 * parsing content, and checking patterns.
 *
 * Import in custom rules:
 * ```javascript
 * const { hasHeading, matchesPattern } = require('claude-code-lint/utils');
 * ```
 *
 * Note: Some functions (fileExists, readFileContent, extractFrontmatter) are
 * re-exported from existing modules for convenience.
 */

import { isObject } from '../type-guards';
import { loadYamlDocument } from '../formats/yaml';
import { escapeRegExp, SEMVER_RE } from '../patterns';

// Re-export commonly used functions from other modules
export { fileExists, readFileContent } from '../filesystem/files';
export { extractFrontmatter, type FrontmatterResult } from '../formats/markdown';

/**
 * Check if markdown content contains a heading at a specific level
 *
 * @param content - Markdown content to search
 * @param text - Heading text to find (case-insensitive)
 * @param level - Heading level (1-6, default: any level)
 * @returns True if heading exists
 *
 * @example
 * if (!hasHeading(content, 'Overview', 2)) {
 *   context.report({ message: 'Missing ## Overview section' });
 * }
 */
export function hasHeading(content: string, text: string, level?: number): boolean {
  const escapedText = escapeRegExp(text);

  if (level) {
    // Match specific heading level
    const regex = new RegExp(`^#{${level}}\\s+${escapedText}\\s*$`, 'im');
    return regex.test(content);
  } else {
    // Match any heading level
    const regex = new RegExp(`^#{1,6}\\s+${escapedText}\\s*$`, 'im');
    return regex.test(content);
  }
}

/**
 * Extract all headings from markdown content
 *
 * @param content - Markdown content to parse
 * @returns Array of headings with level and text
 *
 * @example
 * const headings = extractHeadings(content);
 * if (headings.length === 0) {
 *   context.report({ message: 'File has no headings' });
 * }
 */
export interface Heading {
  level: number;
  text: string;
  line: number;
}

export function extractHeadings(content: string): Heading[] {
  const lines = content.split('\n');
  const headings: Heading[] = [];
  const headingRegex = /^(#{1,6})\s+(.+)$/;

  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(headingRegex);
    if (match) {
      headings.push({
        level: match[1].length,
        text: match[2].trim(),
        line: i + 1,
      });
    }
  }

  return headings;
}

/**
 * Check if content matches a regular expression pattern
 *
 * @param content - Content to search
 * @param pattern - Regular expression to match
 * @returns True if pattern matches
 *
 * @example
 * if (matchesPattern(content, /TODO:|FIXME:/i)) {
 *   context.report({ message: 'Found TODO comments' });
 * }
 */
export function matchesPattern(content: string, pattern: RegExp): boolean {
  return new RegExp(pattern).test(content);
}

/**
 * Count occurrences of a string or pattern in content
 *
 * @param content - Content to search
 * @param search - String or RegExp to count
 * @returns Number of matches
 *
 * @example
 * const count = countOccurrences(content, /\bTODO\b/g);
 * if (count > 5) {
 *   context.report({ message: `Too many TODOs (${count})` });
 * }
 */
export function countOccurrences(content: string, search: string | RegExp): number {
  if (typeof search === 'string') {
    // Only non-empty substrings count. An empty search cannot advance the cursor.
    if (search.length === 0) return 0;
    let count = 0;
    let pos = 0;
    while ((pos = content.indexOf(search, pos)) !== -1) {
      count++;
      pos += search.length;
    }
    return count;
  } else {
    // For RegExp, ensure global flag
    const regex = new RegExp(
      search.source,
      search.flags.includes('g') ? search.flags : search.flags + 'g'
    );
    const matches = content.match(regex);
    return matches ? matches.length : 0;
  }
}

// fileExists and extractFrontmatter are re-exported from other modules above

/**
 * Validate semantic versioning format
 *
 * @param version - Version string to validate
 * @returns True if valid semver format
 *
 * @example
 * if (!validateSemver(pluginVersion)) {
 *   context.report({ message: 'Invalid version format' });
 * }
 */
export function validateSemver(version: string): boolean {
  return SEMVER_RE.test(version);
}

// fileExists and readFileContent re-exported from '../filesystem/files' above

// YAML can also produce objects that represent scalar values, including dates and binary data.
function asRecord(value: unknown): Record<string, unknown> | null {
  return isObject(value) && Object.prototype.toString.call(value) === '[object Object]'
    ? value
    : null;
}

/**
 * Safely parse JSON content
 *
 * @param content - JSON string to parse
 * @returns Parsed object or null if invalid
 *
 * @example
 * const config = parseJSON(context.fileContent);
 * if (!config) {
 *   context.report({ message: 'Invalid JSON' });
 * }
 */
export function parseJSON(content: string): Record<string, unknown> | null {
  try {
    return asRecord(JSON.parse(content));
  } catch {
    return null;
  }
}

/**
 * Safely parse YAML content
 *
 * @param content - YAML string to parse
 * @returns Parsed object or null if invalid
 *
 * @example
 * const config = parseYAML(context.fileContent);
 * if (!config) {
 *   context.report({ message: 'Invalid YAML' });
 * }
 */
export function parseYAML(content: string): Record<string, unknown> | null {
  try {
    return asRecord(loadYamlDocument(content));
  } catch {
    return null;
  }
}

/**
 * Find all lines matching a pattern
 *
 * @param content - Content to search
 * @param pattern - Pattern to match
 * @returns Array of { line: number, text: string, match: string }
 *
 * @example
 * const matches = findLinesMatching(content, /password\s*=\s*['"](.+)['"]/i);
 * matches.forEach(m => {
 *   context.report({
 *     message: 'Hardcoded password detected',
 *     line: m.line
 *   });
 * });
 */
export interface LineMatch {
  line: number;
  text: string;
  match: string;
}

export function findLinesMatching(content: string, pattern: RegExp): LineMatch[] {
  const lines = content.split('\n');
  const matches: LineMatch[] = [];
  const regex = new RegExp(pattern.source, pattern.global ? pattern.flags : pattern.flags + 'g');

  for (let i = 0; i < lines.length; i++) {
    const [match] = lines[i].matchAll(regex);
    if (match) {
      matches.push({
        line: i + 1,
        text: lines[i],
        match: match[0],
      });
    }
  }

  return matches;
}

/**
 * Whether Claude Code reads the file a rule is checking. When discovery recorded the file's
 * readers, that decides. Otherwise Claude Code must be a target and the file mustn't be
 * AGENTS.override.md, which only Codex reads. Rules for Claude Code behavior, such as its
 * size limit and `@path` imports, return early when this is false.
 */
export function isReadByClaudeCode(context: {
  filePath: string;
  targets?: readonly string[];
  readers?: readonly string[];
}): boolean {
  if (context.readers) {
    return context.readers.includes('claude-code');
  }
  const targets = context.targets ?? ['claude-code'];
  const name = context.filePath.split(/[\\/]/).pop();
  return targets.includes('claude-code') && name !== 'AGENTS.override.md';
}
