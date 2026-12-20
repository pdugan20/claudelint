/**
 * Git diff utilities for VCS-aware file selection
 *
 * Used by --changed and --since to scope validation to the files that actually moved.
 *
 * Two details matter to callers and are handled here rather than at every call site:
 *
 * 1. Paths are returned ABSOLUTE. `git diff --name-only` prints paths relative to the git
 *    ROOT, while validators discover files relative to the process cwd. Left unreconciled,
 *    the two path spaces never intersect and scoping silently degrades to "match nothing"
 *    the moment claudelint is run from a subdirectory.
 *
 * 2. DELETED paths are excluded (`--diff-filter=d`). A deletion is a change, so git lists
 *    it, but handing a deleted path to a validator would make it report on a file the
 *    change intentionally removed.
 */

import { execFileSync } from 'child_process';
import { existsSync } from 'fs';
import { resolve } from 'path';

function git(args: string[], cwd = process.cwd()): string {
  return execFileSync('git', args, {
    cwd,
    // gitRoot distinguishes an ordinary non-repository from other Git failures.
    env: { ...process.env, LC_ALL: 'C', LANGUAGE: 'C' },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 32 * 1024 * 1024,
  });
}

function gitRoot(): string | null {
  try {
    return git(['rev-parse', '--show-toplevel']).replace(/\r?\n$/, '');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT')
      throw new Error('Git is required to select changed files.', { cause: error });
    if (/not a git repository/i.test(String(error))) return null;
    throw error;
  }
}

function paths(root: string, args: string[]): string[] {
  return git(args, root)
    .split('\0')
    .filter(Boolean)
    .map((file) => resolve(root, file));
}

function commit(root: string, ref: string): string | undefined {
  try {
    return git(
      ['rev-parse', '--verify', '--quiet', '--end-of-options', ref + '^{commit}'],
      root
    ).trim();
  } catch (error) {
    if ((error as { status?: number }).status === 1) return undefined;
    throw error;
  }
}

/** Files changed on disk since HEAD, including untracked files and the initial working tree. */
export function getChangedFiles(): string[] | null {
  const root = gitRoot();
  if (!root) return null;
  const tracked = commit(root, 'HEAD')
    ? paths(root, ['diff', '--name-only', '--diff-filter=d', '-z', 'HEAD', '--'])
    : paths(root, ['ls-files', '--cached', '--full-name', '-z']).filter((file) => existsSync(file));
  const untracked = paths(root, [
    'ls-files',
    '--others',
    '--exclude-standard',
    '--full-name',
    '-z',
  ]);
  return [...new Set([...tracked, ...untracked])];
}

/** Files changed from the merge base to HEAD. An invalid revision is a usage error. */
export function getFilesSince(ref: string): string[] | null {
  const root = gitRoot();
  if (!root) return null;
  if (!commit(root, 'HEAD'))
    throw new Error('Git has no HEAD commit. Create an initial commit before using --since.');
  const base = commit(root, ref);
  if (!base) throw new Error(`Invalid Git revision for --since: ${ref}`);
  return paths(root, ['diff', '--name-only', '--diff-filter=d', '-z', base + '...HEAD', '--']);
}
