/**
 * Path utility functions for validation rules
 */

import { basename, dirname, posix, win32 } from 'path';

/** Compare native paths using directory boundaries, including the root itself. */
export function isWithin(root: string, file: string): boolean {
  const paths = process.platform === 'win32' ? win32 : posix;
  return withinRoot(paths.relative(root, file), paths);
}

/** Display paths relative to the report directory only for its descendants.
 * In particular, a sibling whose name shares a prefix is outside the tree. */
export function reportPath(file: string, cwd = process.cwd()): string {
  const paths = usesWindowsPaths(file, cwd) ? win32 : posix;
  if (!paths.isAbsolute(file)) return file;
  const rel = paths.relative(cwd, file);
  return rel && withinRoot(rel, paths) ? rel : file;
}

function withinRoot(relative: string, paths: typeof posix): boolean {
  return !paths.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + paths.sep);
}

/** Machine reports are read from the repository, even when a package is linted on its own.
 * A separate API cwd has no implicit meaning to readers outside the process. */
export function artifactPath(file: string, cwd = process.cwd()): string {
  const paths = usesWindowsPaths(file, cwd) ? win32 : posix;
  const absolute = paths.isAbsolute(file) ? file : paths.resolve(cwd, file);
  const workspace = process.env.GITHUB_WORKSPACE;
  if (
    workspace &&
    paths.isAbsolute(workspace) &&
    withinRoot(paths.relative(workspace, cwd), paths)
  ) {
    return reportPath(absolute, workspace);
  }
  if (paths.relative(process.cwd(), cwd)) return absolute;
  return reportPath(file, cwd);
}

/** Use the explicit cwd to interpret relative Windows paths on a different platform. */
export function usesWindowsPaths(file: string, cwd = process.cwd()): boolean {
  const windowsRoot = /^(?:[a-z]:[\\/]|\\\\|\/\/[^/]+\/[^/])/i;
  return process.platform === 'win32' || windowsRoot.test(file) || windowsRoot.test(cwd);
}

/**
 * Gets the parent directory name from a file path
 *
 * Used by name-directory mismatch rules to extract the expected name from path.
 *
 * @param filePath - The file path (e.g., "/path/to/.claude/skills/my-skill/SKILL.md")
 * @returns The parent directory name (e.g., "my-skill")
 *
 * @example
 * getParentDirectoryName('/path/to/.claude/skills/my-skill/SKILL.md')
 * // Returns: 'my-skill'
 *
 * @example
 * getParentDirectoryName('/path/to/.claude/agents/code-reviewer/AGENT.md')
 * // Returns: 'code-reviewer'
 */
export function getParentDirectoryName(filePath: string): string {
  return basename(dirname(filePath));
}

/**
 * Gets the path-derived fallback name for an output style file.
 *
 * Output styles are flat files whose filename is the style name, so the name comes from the
 * filename. Files one level deeper (a directory-per-style layout) take the name from the
 * containing directory instead.
 *
 * @param filePath - Path to an output style markdown file
 * @returns The style name implied by the path
 *
 * @example
 * getOutputStyleName('/path/to/.claude/output-styles/concise.md')
 * // Returns: 'concise'
 *
 * @example
 * getOutputStyleName('/path/to/.claude/output-styles/concise/style.md')
 * // Returns: 'concise'
 */
export function getOutputStyleName(filePath: string): string {
  return isFlatOutputStyle(filePath) ? basename(filePath, '.md') : getParentDirectoryName(filePath);
}

/**
 * Reports whether an output style file uses the flat, documented layout.
 *
 * @param filePath - Path to an output style markdown file
 * @returns True when the file sits directly in an `output-styles` directory
 */
export function isFlatOutputStyle(filePath: string): boolean {
  return getParentDirectoryName(filePath) === 'output-styles';
}
