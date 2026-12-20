import { AsyncLocalStorage } from 'async_hooks';
import { trackInput } from '../filesystem/inputs';
import { readFileSync, existsSync, realpathSync } from 'fs';
import { isAbsolute, join, relative, sep } from 'path';
import ignore, { Ignore } from 'ignore';

/**
 * Default ignore patterns applied to all file discovery.
 *
 * Kept as a single canonical list — no duplicates elsewhere.
 */
export const DEFAULT_IGNORES = ['node_modules', '.git', 'dist', 'build', 'coverage'];

export interface WorkspaceIgnore {
  root: string;
  /** Child packages own their files even when --no-ignore is selected. */
  nestedRoots?: string[];
  ignorePatterns?: string[];
}

interface IgnoreOptions {
  workspaceIgnore?: WorkspaceIgnore;
  ignore?: boolean;
  ignorePattern?: string[];
  config?: { ignorePatterns?: string[] };
}

// Scope a discovery operation, including nested reader and hook lookups, to its own
// options. Concurrent validators and API clients never change one another's filters.
const discovery = new AsyncLocalStorage<IgnoreOptions>();

export function withIgnoreOptions<T>(options: IgnoreOptions, find: () => T): T {
  return discovery.run(options, find);
}

/**
 * Parse a .claudelintignore file into an array of pattern strings.
 *
 * Follows .gitignore format: lines starting with # are comments,
 * blank lines are skipped.
 */
export function parseIgnoreFile(ignoreFilePath: string): string[] {
  trackInput(ignoreFilePath);
  if (!existsSync(ignoreFilePath)) {
    return [];
  }

  const content = readFileSync(ignoreFilePath, 'utf-8');
  const lines = content.split('\n');
  const patterns: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    // Skip empty lines and comments
    if (trimmed === '' || trimmed.startsWith('#')) {
      continue;
    }
    patterns.push(trimmed);
  }

  return patterns;
}

/** Config patterns follow gitignore conventions. Accept native absolute paths under the project too. */
export function configIgnoreFilter(baseDir: string, patterns: string[] = []): Ignore {
  return ignore().add(
    patterns.map((entry) => {
      const negate = entry.startsWith('!');
      let pattern = negate ? entry.slice(1) : entry;
      if (isAbsolute(pattern)) {
        const local = relative(baseDir, pattern);
        if (local && !isAbsolute(local) && local !== '..' && !local.startsWith('..' + sep)) {
          pattern = '/' + local + (pattern.endsWith(sep) ? '/' : '');
        }
      }
      return (negate ? '!' : '') + pattern.split(sep).join('/').replace(/^\.\//, '/');
    })
  );
}

/**
 * Create a node-ignore filter for a project directory.
 *
 * Defaults always apply. Project files and explicit patterns are read in precedence order.
 */
export function createIgnoreFilter(baseDir: string, options = discovery.getStore()): Ignore {
  const ig = ignore().add(DEFAULT_IGNORES);
  if (options?.ignore !== false) {
    ig.add(parseIgnoreFile(join(baseDir, '.gitignore')));
    ig.add(parseIgnoreFile(join(baseDir, '.claudelintignore')));
    ig.add(configIgnoreFilter(baseDir, options?.config?.ignorePatterns));
    ig.add(options?.ignorePattern ?? []);
  }
  return ig;
}

/**
 * Check if a relative path should be ignored.
 *
 * @param filePath - Path relative to the project root
 * @param baseDir - Project root directory (for loading .claudelintignore)
 */
export function isIgnored(filePath: string, baseDir: string): boolean {
  const ig = createIgnoreFilter(baseDir);
  return ig.ignores(filePath);
}

/**
 * Filter an array of absolute paths, removing ignored ones.
 *
 * Converts absolute paths to relative (using baseDir) for matching,
 * then returns the non-ignored absolute paths.
 */
export function filterIgnored(
  absolutePaths: string[],
  baseDir: string,
  options: IgnoreOptions | undefined = discovery.getStore(),
  directory = false
): string[] {
  if (!absolutePaths.length) return [];
  // Root patterns and package patterns use separate relative paths. Both must admit the file.
  const nested = options?.workspaceIgnore?.nestedRoots;
  if (nested?.length) {
    const roots = nested.map((root) => canonical(root));
    const ownedByChild = (path: string, candidates: string[]) =>
      candidates.some((root) => path === root || path.startsWith(root + sep));
    absolutePaths = absolutePaths.filter(
      (file) => !ownedByChild(file, nested) && !ownedByChild(canonical(file), roots)
    );
    if (!absolutePaths.length) return [];
  }
  if (options?.workspaceIgnore && options.workspaceIgnore.root !== baseDir) {
    const { workspaceIgnore, ...local } = options;
    absolutePaths = filterIgnored(
      absolutePaths,
      workspaceIgnore.root,
      { ...local, config: workspaceIgnore },
      directory
    );
    if (!absolutePaths.length) return [];
  }
  const ig = createIgnoreFilter(baseDir, options);
  const excluded = (base: string, file: string) => {
    const path = relative(base, file);
    return (
      !!path &&
      !isAbsolute(path) &&
      path !== '..' &&
      !/^\.\.[/\\]/.test(path) &&
      ig.ignores(directory ? path + '/' : path)
    );
  };
  const root = canonical(baseDir);
  return absolutePaths.filter(
    (file) => !excluded(baseDir, file) && !excluded(root, canonical(file))
  );
}

function canonical(file: string): string {
  try {
    return realpathSync.native(file);
  } catch {
    // Also support virtual paths and dangling links.
    return file;
  }
}
