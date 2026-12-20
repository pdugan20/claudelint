/**
 * Rule: claude-md-file-reference-invalid
 *
 * Errors when CLAUDE.md references file paths (in inline code or code blocks)
 * that do not exist on disk. Only checks paths that look like real file
 * references (contain a dot extension or end with /), not arbitrary code.
 */

import { Rule } from '../../types/rule';
import { dirname, resolve } from 'path';
import { existsSync } from 'fs';

/**
 * Pattern to match file-like paths: must contain a / and a dot-extension,
 * or end with /. Excludes URLs, template variables, and common non-path patterns.
 *
 * A match can't start right after a character that belongs to a longer name, such as
 * the dot in `Xcode.app/Contents` or the tilde in `~/.codex`. Otherwise the tail of
 * that name is reported as a separate, missing file. Paths may start with `./` or `../`.
 */
const FILE_PATH_REGEX = /(?<![\w/.~-])\/?(?:\.\.?\/|\.?[\w-]+\/)+[\w./-]+/g;

/**
 * Patterns to exclude from file reference checking.
 */
function shouldSkipPath(p: string, sourceText: string): boolean {
  // A leading slash can denote an HTTP route or an absolute path, not a relative file.
  if (p.startsWith('/')) return true;
  // URLs — check the surrounding source text for URL context
  if (p.startsWith('http://') || p.startsWith('https://')) return true;
  if (sourceText.includes('http://') || sourceText.includes('https://')) return true;
  // npm package patterns (org scopes)
  if (p.startsWith('@')) return true;
  // Template variables
  if (p.includes('${') || p.includes('{{')) return true;
  if (sourceText.includes('${') || sourceText.includes('{{')) return true;
  // Glob wildcards — these are patterns, not literal paths
  if (p.includes('*') || p.includes('?')) return true;
  if (sourceText.includes('*') || sourceText.includes('?')) return true;
  // Version-like patterns (0.2.0, v1.0.0)
  if (/^\d+\.\d+/.test(p)) return true;
  // No extension and doesn't end with / — likely not a file ref
  if (!/\.\w+$/.test(p) && !p.endsWith('/')) return true;
  // Common code patterns that look like paths but aren't
  if (p.startsWith('node_modules/')) return true;
  if (p.startsWith('dist/')) return true;

  return false;
}

interface FileRef {
  path: string;
  line: number;
  sourceText: string;
}

/**
 * Extract file path references from inline code (backticks) and code blocks.
 */
function extractFileReferences(content: string): FileRef[] {
  const refs: FileRef[] = [];
  const lines = content.split('\n');
  let inCodeBlock = false;
  let fenceChar = '';
  let codeBlockLang = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Track code block boundaries (backtick and tilde fences)
    if (!inCodeBlock) {
      if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
        inCodeBlock = true;
        fenceChar = trimmed[0];
        codeBlockLang = trimmed.slice(3).trim().toLowerCase();
        continue;
      }
    } else {
      if (
        (fenceChar === '`' && trimmed.startsWith('```') && !trimmed.startsWith('````')) ||
        (fenceChar === '~' && trimmed.startsWith('~~~') && !trimmed.startsWith('~~~~'))
      ) {
        inCodeBlock = false;
        fenceChar = '';
        codeBlockLang = '';
        continue;
      }
    }

    // Inside code blocks: only check bash/shell blocks for file args,
    // skip other languages (json, yaml, typescript, etc.) since they
    // contain code patterns that look like paths but aren't references
    if (inCodeBlock) {
      if (codeBlockLang === 'bash' || codeBlockLang === 'sh' || codeBlockLang === 'shell') {
        // Skip comment lines
        if (trimmed.startsWith('#')) continue;

        // P3-2: Use matchAll() instead of manual lastIndex resets
        for (const match of line.matchAll(FILE_PATH_REGEX)) {
          refs.push({ path: match[0], line: i + 1, sourceText: line });
        }
      }
      continue;
    }

    // Outside code blocks: check inline code (backticks) only
    for (const inlineMatch of line.matchAll(/`([^`]+)`/g)) {
      const code = inlineMatch[1];
      for (const pathMatch of code.matchAll(FILE_PATH_REGEX)) {
        refs.push({ path: pathMatch[0], line: i + 1, sourceText: code });
      }
    }
  }

  return refs;
}

export const rule: Rule = {
  meta: {
    id: 'claude-md-file-reference-invalid',
    name: 'File Reference Invalid',
    description: 'File path referenced in CLAUDE.md does not exist',
    category: 'CLAUDE.md',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/claude-md/claude-md-file-reference-invalid',
    docs: {
      recommended: true,
      summary: 'Warns when file paths referenced in CLAUDE.md do not exist on disk.',
      rationale:
        'Stale file references mislead Claude Code into reading or modifying files that no longer exist.',
      details:
        'CLAUDE.md files often reference project files using inline code (backticks) or in bash ' +
        'code blocks. When these file paths point to files that do not exist, the instructions ' +
        'become misleading -- Claude Code may attempt to read or modify non-existent files. This ' +
        'rule extracts file-like paths from inline code and bash/shell code blocks, resolves them ' +
        'relative to the CLAUDE.md location, and verifies they exist on disk. It intelligently ' +
        'skips leading-slash paths (including HTTP routes), URLs, glob patterns, template variables, version strings, and common non-path ' +
        'patterns to minimize false positives.',
      examples: {
        incorrect: [
          {
            description: 'Inline code referencing a file that does not exist',
            code:
              '# Project Setup\n\n' +
              'Configuration is in `src/config/settigns.ts` (check for typos).',
            language: 'markdown',
          },
          {
            description: 'Bash code block referencing a non-existent script',
            code: '# Testing\n\n' + '```bash\n' + './scripts/run-tets.sh\n' + '```',
            language: 'markdown',
          },
        ],
        correct: [
          {
            description: 'Inline code referencing a file that exists',
            code: '# Project Setup\n\n' + 'Configuration is in `src/config/settings.ts`.',
            language: 'markdown',
          },
          {
            description: 'Bash code block referencing an existing script',
            code: '# Testing\n\n' + '```bash\n' + './scripts/run-tests.sh\n' + '```',
            language: 'markdown',
          },
        ],
      },
      howToFix:
        'Verify the file path is correct. Check for typos in the filename or directory. If the ' +
        'file was moved or renamed, update the reference to match the new location. If the file ' +
        'was intentionally deleted, remove the reference from CLAUDE.md.',
      whenNotToUse:
        'Disable this rule if your CLAUDE.md intentionally references files that will be generated ' +
        'later (e.g., build outputs) or if you reference example paths that are illustrative rather ' +
        'than literal.',
      relatedRules: ['claude-md-file-not-found', 'claude-md-npm-script-not-found'],
    },
  },

  validate: (context) => {
    const { filePath, fileContent } = context;

    if (!filePath.endsWith('.md')) return;

    const baseDir = dirname(filePath);
    const projectRoot = context.projectRoot ?? process.cwd();
    const refs = extractFileReferences(fileContent);

    for (const ref of refs) {
      if (shouldSkipPath(ref.path, ref.sourceText)) continue;

      // Check relative to the file's directory AND relative to the project root.
      // CLAUDE.md files typically reference paths from the project root (how Claude
      // Code interprets them), but nested CLAUDE.md files (src/CLAUDE.md, etc.)
      // may also use paths relative to their own location.
      const resolvedFromFile = resolve(baseDir, ref.path);
      const resolvedFromRoot = resolve(projectRoot, ref.path);
      context.dependsOn?.(resolvedFromFile);
      context.dependsOn?.(resolvedFromRoot);
      if (!existsSync(resolvedFromFile) && !existsSync(resolvedFromRoot)) {
        context.report({
          message: `File reference "${ref.path}" does not exist`,
          line: ref.line,
          fix: `Create the file or update the path`,
        });
      }
    }
  },
};
