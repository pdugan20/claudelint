import { glob } from 'glob';
import { readFile, stat } from 'fs/promises';
import { homedir } from 'os';
import { basename, dirname, join, relative, resolve, sep } from 'path';
import { filterIgnored } from '../config/ignore';
import {
  CLAUDE_MD_PATTERNS,
  AGENTS_MD_BLOCKING_FILES,
  SKILL_PATTERNS,
  AGENT_PATTERNS,
  OUTPUT_STYLE_PATTERNS,
  SETTINGS_PATTERNS,
  HOOKS_PATTERNS,
  LSP_PATTERNS,
  PLUGIN_PATTERNS,
  MARKETPLACE_PATTERNS,
  FORMATTABLE_MARKDOWN,
  FORMATTABLE_JSON,
  FORMATTABLE_YAML,
  FORMATTABLE_SHELL,
} from './patterns';

/**
 * Find files matching a glob pattern
 */
export async function findFiles(pattern: string, cwd: string = process.cwd()): Promise<string[]> {
  // Glob with only perf defaults (skip obvious large dirs).
  // Full .gitignore-style filtering (including .claudelintignore) is
  // handled by node-ignore in the post-filter step below.
  const files = await glob(pattern, {
    cwd,
    absolute: true,
    nodir: true,
    dot: true,
    ignore: ['node_modules/**', '.git/**'],
  });

  // Post-filter through node-ignore for full .gitignore spec compliance
  return filterIgnored(files, cwd);
}

/**
 * Read file contents as string
 */
export async function readFileContent(filePath: string): Promise<string> {
  return readFile(filePath, 'utf-8');
}

/**
 * Get file size in bytes
 */
export async function getFileSize(filePath: string): Promise<number> {
  const stats = await stat(filePath);
  return stats.size;
}

/**
 * Check if file exists
 */
export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await stat(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Check if a directory exists
 */
export async function directoryExists(dirPath: string): Promise<boolean> {
  try {
    const stats = await stat(dirPath);
    return stats.isDirectory();
  } catch {
    return false;
  }
}

/**
 * Resolve path relative to base directory
 */
export function resolvePath(basePath: string, relativePath: string): string {
  return resolve(join(basePath, relativePath));
}

/**
 * Find CLAUDE.md files in standard locations
 */
export async function findClaudeMdFiles(basePath: string = process.cwd()): Promise<string[]> {
  const allFiles: string[] = [];

  for (const pattern of CLAUDE_MD_PATTERNS) {
    const files = await findFiles(pattern, basePath);
    allFiles.push(...files);
  }

  return [...new Set(allFiles)]; // Remove duplicates
}

/**
 * Whether a directory has a file that makes Claude Code read CLAUDE.md instead of AGENTS.md.
 * The user's own ~/.claude/CLAUDE.md does not count.
 */
async function hasAgentsMdBlockingFile(directory: string): Promise<boolean> {
  const userClaudeMd = join(homedir(), '.claude', 'CLAUDE.md');
  for (const name of AGENTS_MD_BLOCKING_FILES) {
    const candidate = join(directory, name);
    if (candidate !== userClaudeMd && (await fileExists(candidate))) {
      return true;
    }
  }
  return false;
}

/**
 * Find the AGENTS.md files Claude Code reads by default (Project instructions set to
 * "claude-md-or-agents-md"), per https://code.claude.com/docs/en/memory#agents-md:
 *
 * - None, when the project root or any directory above it has a CLAUDE.md,
 *   .claude/CLAUDE.md, or CLAUDE.local.md.
 * - Otherwise the root AGENTS.md and .claude/AGENTS.md, plus each subdirectory AGENTS.md
 *   whose directory has none of those three files of its own.
 * - Never anything under a .agents/ directory.
 */
export async function findAgentsMdFiles(basePath: string = process.cwd()): Promise<string[]> {
  const root = resolve(basePath);

  let directory = root;
  while (true) {
    if (await hasAgentsMdBlockingFile(directory)) {
      return [];
    }
    const parent = dirname(directory);
    if (parent === directory) {
      break;
    }
    directory = parent;
  }

  const agentsMdFiles: string[] = [];
  for (const file of await findFiles('**/AGENTS.md', root)) {
    // glob matches case-insensitively on macOS and Windows; keep results identical everywhere.
    if (basename(file) !== 'AGENTS.md') {
      continue;
    }

    const fileDirectory = dirname(file);
    const segments = relative(root, file).split(sep);
    if (segments.includes('.agents')) {
      continue;
    }

    const isRootFile = fileDirectory === root || fileDirectory === join(root, '.claude');
    if (isRootFile) {
      agentsMdFiles.push(file);
      continue;
    }

    const isNestedClaudeDirectory = basename(fileDirectory) === '.claude';
    if (!isNestedClaudeDirectory && !(await hasAgentsMdBlockingFile(fileDirectory))) {
      agentsMdFiles.push(file);
    }
  }

  return agentsMdFiles;
}

/**
 * Find skill directories
 */
export async function findSkillDirectories(basePath: string = process.cwd()): Promise<string[]> {
  const allFiles: string[] = [];
  for (const pattern of SKILL_PATTERNS) {
    const files = await findFiles(pattern, basePath);
    allFiles.push(...files);
  }

  const uniqueFiles = [...new Set(allFiles)];
  return uniqueFiles.map((file) => dirname(file));
}

/**
 * Find agent files (flat .md files in agents/ directories)
 */
export async function findAgentFiles(basePath: string = process.cwd()): Promise<string[]> {
  const allFiles: string[] = [];
  for (const pattern of AGENT_PATTERNS) {
    const files = await findFiles(pattern, basePath);
    allFiles.push(...files);
  }

  return [...new Set(allFiles)];
}

/**
 * Find output style files
 * Returns paths to .md files in output-styles directories
 */
export async function findOutputStyleFiles(basePath: string = process.cwd()): Promise<string[]> {
  const patterns: string[] = [...OUTPUT_STYLE_PATTERNS];

  // When --path points directly at an output-styles directory, match the styles inside it
  if (basePath.endsWith('output-styles') || basePath.endsWith('output-styles/')) {
    patterns.push('*.md', '*/*.md');
  }

  const allFiles: string[] = [];
  for (const pattern of patterns) {
    const files = await findFiles(pattern, basePath);
    allFiles.push(...files);
  }

  return [...new Set(allFiles)];
}

/**
 * Find LSP configuration files
 */
export async function findLspFiles(basePath: string = process.cwd()): Promise<string[]> {
  const allFiles: string[] = [];
  for (const pattern of LSP_PATTERNS) {
    const files = await findFiles(pattern, basePath);
    allFiles.push(...files);
  }
  return allFiles;
}

/**
 * Find settings.json files
 */
export async function findSettingsFiles(basePath: string = process.cwd()): Promise<string[]> {
  const allFiles: string[] = [];

  for (const pattern of SETTINGS_PATTERNS) {
    const files = await findFiles(pattern, basePath);
    allFiles.push(...files);
  }

  return allFiles;
}

/**
 * Find hooks.json files
 */
export async function findHooksFiles(basePath: string = process.cwd()): Promise<string[]> {
  const allFiles: string[] = [];
  for (const pattern of HOOKS_PATTERNS) {
    const files = await findFiles(pattern, basePath);
    allFiles.push(...files);
  }
  return allFiles;
}

/**
 * Find MCP configuration files
 */
export async function findMcpFiles(basePath: string = process.cwd()): Promise<string[]> {
  const allFiles: string[] = [];
  for (const pattern of ['**/.mcp.json'] as const) {
    const files = await findFiles(pattern, basePath);
    allFiles.push(...files);
  }
  return allFiles;
}

/**
 * Find plugin manifest files
 */
export async function findPluginManifests(basePath: string = process.cwd()): Promise<string[]> {
  const allFiles: string[] = [];
  for (const pattern of PLUGIN_PATTERNS) {
    const files = await findFiles(pattern, basePath);
    allFiles.push(...files);
  }
  return allFiles;
}

/**
 * Find marketplace manifest files (.claude-plugin/marketplace.json)
 */
export async function findMarketplaceManifests(
  basePath: string = process.cwd()
): Promise<string[]> {
  const allFiles: string[] = [];
  for (const pattern of MARKETPLACE_PATTERNS) {
    const files = await findFiles(pattern, basePath);
    allFiles.push(...files);
  }
  return allFiles;
}

/**
 * Find all formattable files, categorized by type.
 * Used by the format command to discover which files to process.
 */
export async function findAllFormattableFiles(
  basePath: string = process.cwd()
): Promise<{ markdown: string[]; json: string[]; yaml: string[]; shell: string[] }> {
  const resolve = async (patterns: readonly string[]) => {
    const all: string[] = [];
    for (const pattern of patterns) {
      const files = await findFiles(pattern, basePath);
      all.push(...files);
    }
    return [...new Set(all)];
  };

  const [markdown, json, yaml, shell] = await Promise.all([
    resolve(FORMATTABLE_MARKDOWN),
    resolve(FORMATTABLE_JSON),
    resolve(FORMATTABLE_YAML),
    resolve(FORMATTABLE_SHELL),
  ]);

  return { markdown, json, yaml, shell };
}
