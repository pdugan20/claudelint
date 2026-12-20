/**
 * Prettier Programmatic API Wrapper
 *
 * Provides a clean interface to Prettier's programmatic API.
 * Faster than execSync and better error handling.
 */

import * as prettier from 'prettier';
import { readFileSync } from 'fs';
import { writeChanges } from '../../../utils/filesystem/write';

export interface PrettierResult {
  passed: boolean;
  errors: string[];
  formatted: string[];
}

/**
 * Resolve Prettier options for a file, merging project config with filepath.
 */
async function resolveOptions(file: string): Promise<prettier.Options> {
  const config = (await prettier.resolveConfig(file)) || {};
  return { ...config, filepath: file };
}

/**
 * Check if files are formatted with Prettier
 *
 * @param files - Literal paths selected by discovery
 * @returns Result with passed status and lists of unformatted/formatted files
 */
export async function checkPrettier(files: string[]): Promise<PrettierResult> {
  const errors: string[] = [];
  const formatted: string[] = [];

  const uniqueFiles = [...new Set(files)];

  for (const file of uniqueFiles) {
    try {
      const text = readFileSync(file, 'utf-8');
      const options = await resolveOptions(file);
      const isFormatted = await prettier.check(text, options);

      if (isFormatted) {
        formatted.push(file);
      } else {
        errors.push(file);
      }
    } catch {
      errors.push(file);
    }
  }

  return {
    passed: errors.length === 0,
    errors,
    formatted,
  };
}

/**
 * Format files with Prettier
 *
 * @param files - Literal paths selected by discovery
 * @returns Result with passed status and lists of files
 */
export async function formatPrettier(files: string[]): Promise<PrettierResult> {
  const errors: string[] = [];
  const formatted: string[] = [];

  const uniqueFiles = [...new Set(files)];

  for (const file of uniqueFiles) {
    try {
      const text = readFileSync(file, 'utf-8');
      const options = await resolveOptions(file);
      const formattedText = await prettier.format(text, options);

      // Only write if changed
      if (text !== formattedText) {
        writeChanges([{ path: file, source: text, output: formattedText }]);
        formatted.push(file);
      }
    } catch {
      // Track files that failed to format
      errors.push(file);
    }
  }

  return {
    passed: errors.length === 0,
    errors,
    formatted,
  };
}
