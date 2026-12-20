/**
 * Markdownlint Programmatic API Wrapper
 *
 * Provides a clean interface to Markdownlint's programmatic API.
 * Faster than execSync and better error handling.
 */

import { readFileSync, existsSync } from 'fs';
import { writeChanges } from '../../../utils/filesystem/write';
import { join } from 'path';

export interface MarkdownlintResult {
  passed: boolean;
  errors: Record<string, string[]>;
  filesWithErrors: string[];
  filesFixed: string[];
}

interface LintViolation {
  lineNumber: number;
  ruleNames: string[];
  ruleDescription: string;
  fixInfo?: {
    editColumn?: number;
    deleteCount?: number;
    insertText?: string;
    lineNumber?: number;
  } | null;
}

type LintResults = Record<string, LintViolation[]>;

type LintFn = (options: {
  files?: string[];
  strings?: Record<string, string>;
  config: Record<string, unknown>;
  resultVersion?: number;
}) => LintResults;

type ApplyFixesFn = (input: string, errors: LintViolation[]) => string;

/**
 * Load markdownlint config from the project.
 */
function loadConfig(): Record<string, unknown> {
  const configPath = join(process.cwd(), '.markdownlint.json');
  if (!existsSync(configPath)) return { default: true };

  try {
    const config: unknown = JSON.parse(readFileSync(configPath, 'utf8'));
    if (!config || typeof config !== 'object' || Array.isArray(config)) {
      throw new Error('Expected a configuration object');
    }
    return config as Record<string, unknown>;
  } catch (error) {
    throw new Error(`Could not load ${configPath}: ${String(error)}`, { cause: error });
  }
}

/**
 * Check markdown files with markdownlint (report only, no writes).
 */
export async function checkMarkdownlint(
  files: string[],
  fix: boolean = false
): Promise<MarkdownlintResult> {
  if (fix) {
    return fixMarkdownlint(files);
  }

  // Dynamic import -- markdownlint 0.40+ is ESM-only
  const mdlintSync = (await import('markdownlint/sync')) as { lint: LintFn };

  const uniqueFiles = [...new Set(files)];

  if (uniqueFiles.length === 0) {
    return { passed: true, errors: {}, filesWithErrors: [], filesFixed: [] };
  }

  const config = loadConfig();
  const results = mdlintSync.lint({ files: uniqueFiles, config });

  const errors: Record<string, string[]> = {};
  const filesWithErrors: string[] = [];

  for (const [file, violations] of Object.entries(results)) {
    if (violations.length > 0) {
      filesWithErrors.push(file);
      errors[file] = violations.map(
        (v) => `${v.lineNumber}:${v.ruleNames[0]} ${v.ruleDescription}`
      );
    }
  }

  return { passed: filesWithErrors.length === 0, errors, filesWithErrors, filesFixed: [] };
}

/**
 * Fix markdown files with markdownlint using applyFixes.
 *
 * Lints with resultVersion 3 (includes fixInfo), applies fixes via
 * markdownlint's applyFixes(), writes the result, then re-lints to
 * report any remaining unfixable violations.
 */
export async function fixMarkdownlint(files: string[]): Promise<MarkdownlintResult> {
  // Dynamic imports -- markdownlint 0.40+ is ESM-only
  const mdlintSync = (await import('markdownlint/sync')) as { lint: LintFn };
  // @ts-expect-error -- ESM dynamic import type mismatch
  const mdlintMain = (await import('markdownlint')) as { applyFixes: ApplyFixesFn };

  const uniqueFiles = [...new Set(files)];

  if (uniqueFiles.length === 0) {
    return { passed: true, errors: {}, filesWithErrors: [], filesFixed: [] };
  }

  const config = loadConfig();
  const filesFixed: string[] = [];
  const errors: Record<string, string[]> = {};

  // First pass: lint with fixInfo, apply fixes, write back
  for (const file of uniqueFiles) {
    const content = readFileSync(file, 'utf-8');
    const results = mdlintSync.lint({
      strings: { [file]: content },
      config,
      resultVersion: 3,
    });

    const violations = results[file] || [];
    const hasFixable = violations.some((v) => v.fixInfo);

    if (hasFixable) {
      const fixed = mdlintMain.applyFixes(content, violations);
      if (fixed !== content) {
        try {
          writeChanges([{ path: file, source: content, output: fixed }]);
          filesFixed.push(file);
        } catch (error) {
          errors[file] = [error instanceof Error ? error.message : String(error)];
        }
      }
    }
  }

  // Second pass: re-lint to find remaining unfixable issues
  const finalResults = mdlintSync.lint({ files: uniqueFiles, config });

  for (const [file, violations] of Object.entries(finalResults)) {
    if (violations.length > 0) {
      errors[file] = [
        ...(errors[file] ?? []),
        ...violations.map((v) => `${v.lineNumber}:${v.ruleNames[0]} ${v.ruleDescription}`),
      ];
    }
  }
  const filesWithErrors = Object.keys(errors);
  return { passed: filesWithErrors.length === 0, errors, filesWithErrors, filesFixed };
}
