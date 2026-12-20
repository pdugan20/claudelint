/**
 * Auto-fix functionality for claudelint
 *
 * Applies automatic fixes to resolve validation issues.
 */

import { readFileSync } from 'fs';
import { writeChanges } from '../filesystem/write';
import { applyEdits } from './edits';
import { createTwoFilesPatch } from 'diff';
import { AutoFix } from '../../validators/file-validator';

export interface FixerOptions {
  /** Run in dry-run mode (don't actually modify files) */
  dryRun?: boolean;
  /** Which types of issues to fix: 'errors', 'warnings', or 'all' */
  fixType?: 'errors' | 'warnings' | 'all';
}

export interface FixResult {
  /** Number of fixes successfully applied */
  fixesApplied: number;
  /** Number of files modified */
  filesFixed: number;
  /** Files that were modified */
  modifiedFiles: string[];
  /** Fixes that failed to apply */
  failedFixes: Array<{ fix: AutoFix; error: string }>;
  /** Unified diff output for preview */
  diff?: string;
}

export class Fixer {
  private fixes: Map<string, AutoFix[]> = new Map();
  private options: FixerOptions;

  constructor(options: FixerOptions = {}) {
    this.options = {
      dryRun: false,
      fixType: 'all',
      ...options,
    };
  }

  /**
   * Register a fix to be applied
   */
  registerFix(fix: AutoFix): void {
    const existing = this.fixes.get(fix.filePath) || [];
    existing.push(fix);
    this.fixes.set(fix.filePath, existing);
  }

  /**
   * Apply all registered fixes using ESLint-style range splicing.
   *
   * Fixes are sorted by range start position and applied left-to-right.
   * Overlapping fixes are skipped (the earlier fix wins).
   */
  applyFixes(): FixResult {
    const result: FixResult = {
      fixesApplied: 0,
      filesFixed: 0,
      modifiedFiles: [],
      failedFixes: [],
      diff: '',
    };

    const diffs: string[] = [];

    for (const [filePath, fileFixes] of this.fixes.entries()) {
      let pending = fileFixes;
      try {
        const source = readFileSync(filePath, 'utf8');
        const { output, applied, failed } = applyEdits(filePath, source, fileFixes);
        result.failedFixes.push(...failed);
        if (output === source) continue;
        pending = applied;
        const diff = createTwoFilesPatch(filePath, filePath, source, output, 'original', 'fixed');
        if (!this.options.dryRun) writeChanges([{ path: filePath, source, output }]);

        diffs.push(diff);
        result.fixesApplied += applied.length;
        result.filesFixed++;
        result.modifiedFiles.push(filePath);
      } catch (error) {
        for (const fix of pending) {
          result.failedFixes.push({
            fix,
            error: `Failed to process file: ${error instanceof Error ? error.message : String(error)}`,
          });
        }
      }
    }

    result.diff = diffs.join('\n');

    return result;
  }

  /**
   * Get count of registered fixes
   */
  getFixCount(): number {
    let count = 0;
    for (const fixes of this.fixes.values()) {
      count += fixes.length;
    }
    return count;
  }

  /**
   * Get count of files with fixes
   */
  getFileCount(): number {
    return this.fixes.size;
  }

  /**
   * Clear all registered fixes
   */
  clear(): void {
    this.fixes.clear();
  }
}
