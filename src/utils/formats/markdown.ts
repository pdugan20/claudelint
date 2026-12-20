/**
 * Utilities for parsing and validating markdown files
 */

import { parsers } from 'prettier/plugins/markdown';
import type { ParserOptions } from 'prettier';
import { isDeepStrictEqual } from 'util';
import { isObject } from '../type-guards';
import { loadYamlDocument, yamlScalarEdit } from './yaml';
import { escapeRegExp, isImportPath } from '../patterns';

const FRONTMATTER_HEADER = /^(---[ \t]*\r?\n)([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

export interface FrontmatterResult<T = Record<string, unknown>> {
  frontmatter: T | null;
  content: string;
  hasFrontmatter: boolean;
}

/**
 * Extract YAML frontmatter from markdown content
 */
export function extractFrontmatter<T = Record<string, unknown>>(
  content: string
): FrontmatterResult<T> {
  // P1-4: Normalize Windows line endings to avoid \r in captured groups
  const normalized = content.replace(/\r\n/g, '\n');
  const match = normalized.match(FRONTMATTER_HEADER);

  if (!match) {
    return {
      frontmatter: null,
      content: normalized,
      hasFrontmatter: false,
    };
  }

  const frontmatterYaml = match[2];
  const markdownContent = normalized.slice(match[0].length).replace(/^(?:[ \t]*\n)+/, '');

  try {
    const frontmatter = loadYamlDocument(frontmatterYaml) as T;

    return {
      frontmatter,
      content: markdownContent,
      hasFrontmatter: true,
    };
  } catch (error) {
    throw new Error(
      `Failed to parse YAML frontmatter: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error }
    );
  }
}

/**
 * Replace a single top-level string without reserializing comments, spacing or newlines.
 * Decline ambiguous styles (aliases, block scalars, etc.) and require a lossless round trip.
 */
export function frontmatterStringEdit(
  content: string,
  data: Record<string, unknown>,
  key: string,
  value: string
): { range: [number, number]; text: string } | undefined {
  const header = content.match(FRONTMATTER_HEADER);
  if (!header || typeof data[key] !== 'string') return;
  try {
    const edit = yamlScalarEdit(header[2], key, value);
    if (!edit) return;
    const start = header[1].length + edit.start;
    const end = header[1].length + edit.end;
    const updated = content.slice(0, start) + edit.text + content.slice(end);
    if (isDeepStrictEqual(extractFrontmatter(updated).frontmatter, { ...data, [key]: value })) {
      return { range: [start, end], text: edit.text };
    }
  } catch {
    // Retain the diagnostic without a fix when the replacement would break YAML.
    return;
  }
  return;
}

/**
 * Extract import statements from markdown content
 * Format: @path/to/file
 */
export interface Import {
  path: string;
  line: number;
}

/**
 * Extract import paths from markdown content (without line numbers).
 *
 * Delegates to `extractImportsWithLineNumbers()` and strips metadata.
 * This follows the "simple wraps complex" pattern from @eslint-community/eslint-utils.
 */
export function extractImports(content: string): string[] {
  return extractImportsWithLineNumbers(content).map((imp) => imp.path);
}

/**
 * Extract import statements with line numbers from markdown content.
 *
 * Skips fenced and indented code blocks and inline code.
 * Filters out non-import @ references (decorators, JSDoc tags, emails)
 * using `isImportPath()` from patterns.ts.
 */
export function extractImportsWithLineNumbers(
  content: string,
  scope: 'text' | 'code' = 'text'
): Import[] {
  const imports: Import[] = [];
  const lines =
    scope === 'text'
      ? maskCodeBlocks(content).split('\n')
      : Array.from(markdownLines(content), ({ code }) => code ?? '');
  for (const [index, line] of lines.entries()) {
    for (const match of line.matchAll(/(?:^|\s)@(\S+)/g)) {
      if (isImportPath(match[1])) imports.push({ path: match[1], line: index + 1 });
    }
  }
  return imports;
}

/**
 * Count lines in content
 */
export function countLines(content: string): number {
  return content.split('\n').length;
}

/**
 * Get the line number of a frontmatter field
 * Returns the line number (1-indexed) where the field is defined, or 1 if not found
 */
export function getFrontmatterFieldLine(content: string, fieldName: string): number {
  const match = content.match(FRONTMATTER_HEADER);

  if (!match) {
    return 1; // No frontmatter, default to line 1
  }

  const frontmatterYaml = match[2];
  const lines = frontmatterYaml.split('\n');

  for (let i = 0; i < lines.length; i++) {
    // Match field at start of line (accounting for whitespace)
    const escaped = escapeRegExp(fieldName);
    const fieldRegex = new RegExp(`^\\s*${escaped}\\s*:`);
    if (fieldRegex.test(lines[i])) {
      return i + 2; // +1 for 0-indexed, +1 for opening ---
    }
  }

  return 2; // Field not found, default to first line after opening ---
}

/**
 * Extracts body content (everything after frontmatter) from markdown
 *
 * Used by body content validation rules to check minimum length and required sections.
 *
 * @param content - The full markdown content including frontmatter
 * @returns Body content after frontmatter, or empty string if no body
 *
 * @example
 * const body = extractBodyContent(content);
 * if (body.length < 50) {
 *   context.report({ message: 'Body too short' });
 * }
 */
export function extractBodyContent(content: string): string {
  return extractBodyWithOffset(content).body.trim();
}

/** Keep leading blank lines when a rule needs to report positions in the source. */
export function extractBodyWithOffset(content: string): { body: string; offset: number } {
  const normalized = content.replace(/\r\n/g, '\n');
  const match = normalized.match(FRONTMATTER_HEADER);
  if (!match) return { body: '', offset: 0 };
  return { body: normalized.slice(match[0].length), offset: countLines(match[0]) - 1 };
}

/**
 * Checks if markdown body contains a section matching a pattern
 *
 * Used by body content validation rules to verify required sections exist.
 *
 * @param body - The markdown body content (after frontmatter)
 * @param sectionRegex - Regular expression to match section heading
 * @returns True if section is found
 *
 * @example
 * const hasSystemPrompt = hasMarkdownSection(body, /#{1,3}\s*system\s*prompt/i);
 * if (!hasSystemPrompt) {
 *   context.report({ message: 'Missing System Prompt section' });
 * }
 */
export function hasMarkdownSection(body: string, sectionRegex: RegExp): boolean {
  return sectionRegex.test(body);
}

/**
 * Reduce a Markdown link destination to the file path it points at.
 *
 * Drops an optional link title (`file.md "Title"`), angle brackets around the
 * destination, and the `#fragment` or `?query` part, which name a heading or a
 * parameter inside the file rather than a different file. Percent-encoded characters
 * are decoded so `my%20guide.md` matches `my guide.md` on disk. Returns an empty
 * string for a destination that is only a fragment or query.
 *
 * @example
 * linkDestinationToPath('references/guide.md#setup') // 'references/guide.md'
 * linkDestinationToPath('<my guide.md> "Guide"')     // 'my guide.md'
 */
export function linkDestinationToPath(destination: string): string {
  let target = destination.trim();

  if (target.startsWith('<')) {
    const end = target.indexOf('>');
    target = end === -1 ? target.slice(1) : target.slice(1, end);
  } else {
    target = target.split(/\s+/)[0] ?? '';
  }

  return decodeLinkPath(target);
}

function decodeLinkPath(url: string): string {
  const target = url.replace(/[#?].*$/, '');

  try {
    return decodeURIComponent(target);
  } catch {
    return target;
  }
}

/** Keep the parser's offsets relative to the original source. A directive
 * on a line of its own inside a multiline example should remain literal
 * even when its HTML comment would otherwise end the paragraph. */
function withoutCode(content: string, keepWidth: boolean): string {
  const text = content.replace(/\r(?!\n)/g, '\n');
  if (!/`|~{3}|\t| {4}/.test(text)) return text;
  const bom = text.startsWith('\uFEFF') ? 1 : 0;
  const source = text.slice(bom).replace(/<!--(?=[ \t]*claudelint-)/g, '....');
  let start = 0;
  let output = '';
  for (const node of markdownNodes(source)) {
    if ((node.type !== 'inlineCode' && node.type !== 'code') || !node.position) continue;
    const begin = bom + node.position.start.offset;
    const end = bom + node.position.end.offset;
    output +=
      text.slice(start, begin) + text.slice(begin, end).replace(/[^\r\n]/g, keepWidth ? ' ' : '');
    start = end;
  }
  return output + text.slice(start);
}

/** Source ranges for inline code outside link labels. Use original offsets
 * for edits so delimiters, BOMs, CRLF pairs and Unicode are preserved. */
export function* unlinkedCodeSpans(
  content: string
): Generator<{ raw: string; range: [number, number]; line: number }> {
  if (!content.includes('`')) return;
  const bom = content.startsWith('\uFEFF') ? 1 : 0;
  for (const node of markdownNodes(content.slice(bom), true)) {
    if (node.type !== 'inlineCode' || !node.position) continue;
    const { start, end } = node.position;
    const range: [number, number] = [bom + start.offset, bom + end.offset];
    yield { raw: content.slice(...range), range, line: start.line };
  }
}

/** Only parsed links and images have destinations. An unmatched bracket in
 * an earlier Markdown block cannot supply the label for a later one. */
export function* markdownFileLinks(content: string): Generator<{ path: string; line: number }> {
  if (!content.includes('](')) return;
  for (const node of markdownNodes(content)) {
    if ((node.type !== 'link' && node.type !== 'image') || !node.url || !node.position) continue;
    const path = decodeLinkPath(node.url).replace(/^\.\//, '');
    if (!path || /^(?:[a-z][\w+.-]*:|\/)/i.test(path)) continue;
    yield { path, line: node.position.start.line };
  }
}

/** Mask code examples without shifting surrounding source offsets. */
export function maskCodeBlocks(content: string): string {
  return withoutCode(content, true);
}

/**
 * Strips fenced and indented code blocks and inline code from Markdown content.
 *
 * Uses Markdown block positions and inline tokens to handle
 * unclosed fences, tilde fences (~~~), and nested backtick syntax. Code lines
 * are replaced with empty strings to preserve line numbers for downstream rules.
 */
export function stripCodeBlocks(content: string): string {
  return withoutCode(content, false)
    .split('\n')
    .map((line) => (/^\s*$/.test(line) ? '' : line))
    .join('\n');
}

type MarkdownLine = { text: string; number: number } & (
  | { kind: 'text' | 'open' | 'close'; language?: never; code?: never }
  | { kind: 'code'; language: string; code: string }
);

interface MarkdownNode {
  type: string;
  url?: string;
  children?: MarkdownNode[];
  lang?: string;
  value?: string;
  position?: {
    start: { line: number; offset: number };
    end: { line: number; column: number; offset: number };
  };
}

function isMarkdownRoot(value: unknown): value is { children: MarkdownNode[] } {
  return (
    isObject(value) &&
    value.type === 'root' &&
    Array.isArray(value.children) &&
    value.children.every((node: unknown) => isObject(node) && typeof node.type === 'string')
  );
}

/** Traverse nodes in source order, including links and code inside containers. */
function* markdownNodes(content: string, skipLinks = false): Generator<MarkdownNode> {
  const root: unknown = parsers.markdown.parse(content, { parser: 'markdown' } as ParserOptions);
  if (!isMarkdownRoot(root)) {
    throw new Error('Expected a synchronous Markdown syntax tree from Prettier');
  }
  const stack = root.children.slice().reverse();
  while (stack.length) {
    const node = stack.pop();
    if (!node) break;
    if (skipLinks && (node.type === 'link' || node.type === 'linkReference')) continue;
    yield node;
    if (node.children) {
      for (let i = node.children.length - 1; i >= 0; i--) stack.push(node.children[i]);
    }
  }
}

/** Use Prettier's Markdown parser for container boundaries and the original
 * lines for masking. Column counts can differ from offsets when a list or
 * blockquote contains tabs, and continuations can omit the marker entirely. */
function parseFences(content: string, lines: string[]): Map<number, MarkdownLine> {
  const blocks = new Map<number, MarkdownLine>();
  if (!/`{3}|~{3}/.test(content)) return blocks;
  for (const node of markdownNodes(content)) {
    if (node.type !== 'code' || !node.position) continue;
    const { start, end } = node.position;
    // An indented code block has no fence at its starting offset.
    if (!/^(`{3}|~{3})/.test(content.slice(start.offset, start.offset + 3))) continue;

    const first = start.line;
    const last = end.line - (end.column === 1 ? 1 : 0);
    const body = node.value ? node.value.split(/\r?\n/) : [];
    const language = node.lang?.toLowerCase() ?? '';
    blocks.set(first, { kind: 'open', number: first, text: lines[first - 1] });
    for (let number = first + 1; number <= last; number++) {
      const text = lines[number - 1];
      // An unfinished fence can end at EOF or when its list or quote ends.
      // Its final content line may itself look like a closing fence.
      if (number === last && last > first + body.length && /(?:`{3}|~{3})[ \t]*\r?$/.test(text)) {
        blocks.set(number, { kind: 'close', number, text });
      } else {
        blocks.set(number, {
          kind: 'code',
          number,
          text,
          language,
          code: body[number - first - 1] ?? '',
        });
      }
    }
  }

  return blocks;
}

/** Keep original text and line numbers alongside the decoded code in each fence. */
export function* markdownLines(content: string): Generator<MarkdownLine> {
  // Prettier excludes an initial byte-order mark from its offsets and
  // treats a lone carriage return as a newline. Mirror that line structure
  // while retaining the original widths (including CRLF) for source edits.
  const source = content.replace(/\r(?!\n)/g, '\n');
  const lines = source.split('\n');
  const blocks = parseFences(source.replace(/^\uFEFF/, ''), lines);
  for (const [index, text] of lines.entries()) {
    const number = index + 1;
    yield blocks.get(number) ?? { kind: 'text', number, text };
  }
}

/** Mask fenced code while preserving character offsets and inline code in link labels. */
export function stripFencedCodeBlocks(content: string): string {
  return Array.from(markdownLines(content), ({ kind, text }) =>
    kind === 'text' ? text : text.replace(/[^\r]/g, ' ')
  ).join('\n');
}
