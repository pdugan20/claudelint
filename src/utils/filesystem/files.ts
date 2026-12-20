import { glob } from 'glob';
import { trackInput } from './inputs';
import { readdir, readFile, realpath, stat } from 'fs/promises';
import { homedir } from 'os';
import { basename, dirname, join, relative, resolve, sep } from 'path';
import { filterIgnored } from '../config/ignore';
import { codexInlineHooksFile, codexPluginHookFiles } from '../formats/hook-readers';
import type { VirtualFile } from '../../validators/file-validator';
import type { ClaudeLintConfig, TargetAgent } from '../config/types';
import {
  CLAUDE_MD_PATTERNS,
  AGENTS_MD_BLOCKING_FILES,
  SKILL_PATTERNS,
  EXPLICIT_PATH_SKILL_PATTERNS,
  AGENT_PATTERNS,
  OUTPUT_STYLE_PATTERNS,
  SETTINGS_PATTERNS,
  HOOKS_PATTERNS,
  LSP_PATTERNS,
  PLUGIN_PATTERNS,
  MARKETPLACE_PATTERNS,
  APPROVALS_PATTERNS,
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
  trackInput(filePath);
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
  return resolve(basePath, relativePath);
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

/** Whether the directory or any directory above it has a file that blocks AGENTS.md. */
async function hasAgentsMdBlockingFileAtOrAbove(directory: string): Promise<boolean> {
  let current = directory;
  while (true) {
    if (await hasAgentsMdBlockingFile(current)) {
      return true;
    }
    const parent = dirname(current);
    if (parent === current) {
      return false;
    }
    current = parent;
  }
}

/**
 * Find the AGENTS.md files Claude Code reads, per https://code.claude.com/docs/en/memory#agents-md.
 *
 * With Project instructions at its default, "claude-md-or-agents-md":
 *
 * - None, when the project root or any directory above it has a CLAUDE.md,
 *   .claude/CLAUDE.md, or CLAUDE.local.md.
 * - Otherwise the root AGENTS.md and .claude/AGENTS.md, plus each subdirectory AGENTS.md
 *   whose directory has none of those three files of its own.
 *
 * With "claude-md-and-agents-md", every one of those AGENTS.md files, whatever CLAUDE.md
 * files exist. withoutDuplicateAgentsMd() later drops one that a CLAUDE.md symlinks to.
 *
 * Never anything under a .agents/ directory.
 *
 * When `targets` includes 'codex', also adds the instruction file Codex reads in each folder
 * (see findCodexInstructionFiles()), whatever CLAUDE.md files exist. When it doesn't include
 * 'claude-code', only Codex's files are returned.
 */
export async function findAgentsMdFiles(
  basePath: string = process.cwd(),
  instructionFiles: ClaudeLintConfig['instructionFiles'] = 'claude-md-or-agents-md',
  targets: readonly TargetAgent[] = ['claude-code'],
  virtual?: VirtualFile
): Promise<string[]> {
  const files = new Set<string>();
  if (targets.includes('claude-code')) {
    for (const file of await findClaudeCodeAgentsMdFiles(basePath, instructionFiles, virtual)) {
      files.add(file);
    }
  }
  if (targets.includes('codex')) {
    for (const file of await findCodexInstructionFiles(basePath, virtual)) {
      files.add(file);
    }
  }
  return [...files];
}

/** Codex's project instruction file names, in the order it checks them in each folder. */
export const CODEX_INSTRUCTION_FILE_NAMES = ['AGENTS.override.md', 'AGENTS.md'] as const;

/**
 * Find the instruction file Codex reads in each folder of the project, per
 * https://learn.chatgpt.com/docs/agent-configuration/agents-md: in each folder it uses
 * AGENTS.override.md, or AGENTS.md when there is no override, and skips empty files.
 *
 * Folders whose path includes a dot-folder, such as .claude/ or .agents/, are skipped: Codex
 * walks from the project root to the folder it works in, and those aren't working folders.
 * Custom names from Codex's project_doc_fallback_filenames setting aren't found.
 */
export async function findCodexInstructionFiles(
  basePath: string = process.cwd(),
  virtual?: VirtualFile
): Promise<string[]> {
  const root = resolve(basePath);
  const directories = new Set<string>();
  if (virtual && !isInsideDotFolder(root, dirname(virtual.path)))
    directories.add(dirname(virtual.path));
  for (const name of CODEX_INSTRUCTION_FILE_NAMES) {
    for (const file of await findFiles(`**/${name}`, root)) {
      if (!isInsideDotFolder(root, dirname(file))) {
        directories.add(dirname(file));
      }
    }
  }

  const result: string[] = [];
  for (const directory of directories) {
    const file = await codexInstructionFileIn(directory, virtual);
    if (file) {
      result.push(file);
    }
  }
  // A folder can be found through an unignored AGENTS.md while the override Codex reads there
  // is ignored. Drop the ignored file without falling back to the AGENTS.md it shadows.
  return filterIgnored(result, root).sort();
}

/**
 * The instruction file Codex reads in a folder: the first of AGENTS.override.md and AGENTS.md
 * that exists with this exact name and isn't empty. Undefined when there's none.
 */
export async function codexInstructionFileIn(
  directory: string,
  virtual?: VirtualFile
): Promise<string | undefined> {
  let entries: string[];
  try {
    entries = await readdir(directory);
  } catch {
    entries = [];
  }
  for (const name of CODEX_INSTRUCTION_FILE_NAMES) {
    if (virtual?.path === join(directory, name)) {
      if (virtual.content.length) return virtual.path;
      continue;
    }
    if (!entries.includes(name)) {
      continue;
    }
    const file = join(directory, name);
    try {
      const info = await stat(file);
      if (info.isFile() && info.size > 0) {
        return file;
      }
    } catch {
      // A dangling symlink; try the next name.
    }
  }
  return undefined;
}

/** Whether `directory` is inside a dot-folder, such as .claude/ or .agents/, below `root`. */
export function isInsideDotFolder(root: string, directory: string): boolean {
  return relative(root, directory)
    .split(sep)
    .filter(Boolean)
    .some((segment) => segment.startsWith('.'));
}

/** The nearest folder at or above `directory` with a .git entry, which Codex treats as the project root. */
export async function findCodexProjectRoot(directory: string): Promise<string | undefined> {
  let current = directory;
  while (true) {
    if (await fileExists(join(current, '.git'))) {
      return current;
    }
    const parent = dirname(current);
    if (parent === current) {
      return undefined;
    }
    current = parent;
  }
}

/** The AGENTS.md files Claude Code reads; see findAgentsMdFiles(). */
async function findClaudeCodeAgentsMdFiles(
  basePath: string,
  instructionFiles: ClaudeLintConfig['instructionFiles'] = 'claude-md-or-agents-md',
  virtual?: VirtualFile
): Promise<string[]> {
  const root = resolve(basePath);
  const readsBothFiles = instructionFiles === 'claude-md-and-agents-md';
  if (!readsBothFiles && (await hasAgentsMdBlockingFileAtOrAbove(root))) {
    return [];
  }

  const agentsMdFiles: string[] = [];
  const candidates = new Set(await findFiles('**/AGENTS.md', root));
  if (virtual && basename(virtual.path) === 'AGENTS.md') candidates.add(virtual.path);
  for (const file of candidates) {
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
    const isNestedClaudeDirectory = !isRootFile && basename(fileDirectory) === '.claude';
    if (isNestedClaudeDirectory) {
      continue;
    }

    if (readsBothFiles || isRootFile || !(await hasAgentsMdBlockingFile(fileDirectory))) {
      agentsMdFiles.push(file);
    }
  }

  return agentsMdFiles;
}

/** The file's real path, or the path itself when it can't be resolved (a dangling symlink). */
export async function realpathOrSelf(file: string): Promise<string> {
  try {
    return await realpath(file);
  } catch {
    return file;
  }
}

/**
 * Drop an AGENTS.md whose real path matches another file in the list, such as a CLAUDE.md
 * symlinked to it. Claude Code reads that content once, and it is validated as the other
 * file. Apply this to the final validation set: when a scoped run keeps only the AGENTS.md,
 * it stays.
 */
export async function withoutDuplicateAgentsMd(files: string[]): Promise<string[]> {
  const otherRealPaths = new Set<string>();
  for (const file of files) {
    if (basename(file) !== 'AGENTS.md') {
      otherRealPaths.add(await realpathOrSelf(file));
    }
  }

  const result: string[] = [];
  for (const file of files) {
    const isDuplicate =
      basename(file) === 'AGENTS.md' && otherRealPaths.has(await realpathOrSelf(file));
    if (!isDuplicate) {
      result.push(file);
    }
  }
  return result;
}

/**
 * Find skill directories.
 *
 * Searches `.agents/skills`, `.claude/skills` (at any depth) and a plugin-level
 * `skills/` folder. With `explicitPath`, `basePath` may also be a single skill folder
 * or a folder whose children are skills.
 *
 * A skill reachable through more than one path, such as `.claude/skills/x` symlinked to
 * `.agents/skills/x`, is returned once, under the path that doesn't go through a symlink
 * inside `basePath`. That is the path Git reports changes under, so `--changed` and
 * `--since` scoping keeps matching it. When every path goes through a symlink, the first
 * one found in pattern order is used.
 */
export async function findSkillDirectories(
  basePath: string = process.cwd(),
  options: { explicitPath?: boolean } = {}
): Promise<string[]> {
  const patterns: string[] = [...SKILL_PATTERNS];
  if (options.explicitPath) {
    patterns.push(...EXPLICIT_PATH_SKILL_PATTERNS);
  }

  const allFiles: string[] = [];
  for (const pattern of patterns) {
    const files = await findFiles(pattern, basePath);
    allFiles.push(...files.sort());
  }

  const realBase = await realpathOrSelf(basePath);
  const byRealPath = new Map<string, string>();
  for (const file of allFiles) {
    const dir = dirname(file);
    const real = await realpathOrSelf(dir);
    const current = byRealPath.get(real);
    if (current === undefined) {
      byRealPath.set(real, dir);
    } else if (real === join(realBase, relative(basePath, dir))) {
      // This path reaches the skill without a symlink, so it is the canonical location.
      byRealPath.set(real, dir);
    }
  }
  return [...byRealPath.values()];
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
 * Find hooks files: each plugin's hooks/hooks.json, .codex/hooks.json, and the hooks files
 * a plugin's Codex settings point to.
 */
export async function findHooksFiles(
  basePath: string = process.cwd(),
  includeInvalidToml = false
): Promise<string[]> {
  const allFiles: string[] = [];
  for (const pattern of HOOKS_PATTERNS) {
    const files = await findFiles(pattern, basePath);
    allFiles.push(...files);
  }
  const manifests = await findPluginManifests(basePath);
  const roots = manifests.map((manifest) =>
    /(^|[\\/])\.(claude|codex)-plugin[\\/]plugin\.json$/.test(manifest)
      ? dirname(dirname(manifest))
      : dirname(manifest)
  );
  const seen = new Set(allFiles.map((file) => resolve(file)));
  const referenced = filterIgnored(codexPluginHookFiles([...new Set(roots)]), basePath);
  for (const file of referenced) {
    if (!seen.has(file)) {
      seen.add(file);
      allFiles.push(file);
    }
  }
  // A Codex config.toml counts as a hooks file only when it declares hooks inline.
  for (const file of await findFiles('**/.codex/config.toml', basePath)) {
    try {
      if (codexInlineHooksFile(await readFileContent(file), true) !== undefined)
        allFiles.push(file);
    } catch {
      // A standalone hooks run must report unreadable and malformed files itself.
      if (includeInvalidToml) allFiles.push(file);
    }
  }
  return allFiles;
}

/**
 * Find MCP configuration files
 */
export async function findMcpFiles(basePath: string = process.cwd()): Promise<string[]> {
  const allFiles: string[] = [];
  for (const pattern of ['**/.mcp.json', '**/.codex/config.toml'] as const) {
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
 * Find Claude Approvals files: each directory's policy file and the classifier definitions.
 * Approvals reads .claude/approvals.yaml only where .claude/approvals.yml is absent.
 */
export async function findApprovalsFiles(basePath: string = process.cwd()): Promise<string[]> {
  const approvalsFiles: string[] = [];
  for (const pattern of APPROVALS_PATTERNS) {
    for (const file of await findFiles(pattern, basePath)) {
      const shadowedByYml =
        file.endsWith('.yaml') && (await fileExists(file.replace(/\.yaml$/, '.yml')));
      if (!shadowedByYml && (await hasExactName(file, basename(pattern)))) {
        approvalsFiles.push(file);
      }
    }
  }
  return approvalsFiles;
}

/**
 * Whether the file's directory holds this exact filename. glob can match case-insensitively
 * on macOS and Windows and return the pattern's spelling, so the path alone can't tell.
 */
async function hasExactName(file: string, name: string): Promise<boolean> {
  return (await readdir(dirname(file))).includes(name);
}

/**
 * Find all formattable files, categorized by type.
 * Used by the format command to discover which files to process.
 */
export async function findAllFormattableFiles(
  basePath: string = process.cwd(),
  instructionFiles?: ClaudeLintConfig['instructionFiles'],
  targets?: readonly TargetAgent[]
): Promise<{ markdown: string[]; json: string[]; yaml: string[]; shell: string[] }> {
  const resolve = async (patterns: readonly string[]) => {
    const all: string[] = [];
    for (const pattern of patterns) {
      const files = await findFiles(pattern, basePath);
      all.push(...files);
    }
    return [...new Set(all)];
  };

  const [markdown, agentsMd, json, yaml, shell] = await Promise.all([
    resolve(FORMATTABLE_MARKDOWN),
    findAgentsMdFiles(basePath, instructionFiles, targets),
    resolve(FORMATTABLE_JSON),
    resolve(FORMATTABLE_YAML),
    resolve(FORMATTABLE_SHELL),
  ]);

  // Format the same instruction files the CLAUDE.md validator checks: Claude Code's own files
  // only when it's a target, and the AGENTS.md files the targets read.
  const claudeCodeTargeted = (targets ?? ['claude-code']).includes('claude-code');
  const otherMarkdown = claudeCodeTargeted
    ? markdown
    : markdown.filter((file) => !isClaudeCodeInstructionFile(file));
  const instructionMarkdown = await withoutDuplicateAgentsMd([...otherMarkdown, ...agentsMd]);
  return { markdown: instructionMarkdown, json, yaml, shell };
}

/** CLAUDE.md, CLAUDE.local.md and .claude/rules/ files, which only Claude Code reads. */
function isClaudeCodeInstructionFile(file: string): boolean {
  const name = basename(file);
  return (
    name === 'CLAUDE.md' ||
    name === 'CLAUDE.local.md' ||
    file.split(sep).join('/').includes('/.claude/rules/')
  );
}
