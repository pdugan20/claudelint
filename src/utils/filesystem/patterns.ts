/**
 * Centralized file pattern constants for Claude Code file discovery.
 *
 * Single source of truth for all glob patterns used across the codebase:
 * validators, format command, watch command, init wizard, and files.ts.
 *
 * Aligned with official Claude Code documentation:
 *   - Memory:   https://code.claude.com/docs/en/memory
 *   - Skills:   https://code.claude.com/docs/en/skills
 *   - Hooks:    https://code.claude.com/docs/en/hooks
 *   - Agents:   https://code.claude.com/docs/en/sub-agents
 *   - Plugins:  https://code.claude.com/docs/en/plugins-reference
 *   - Settings: https://code.claude.com/docs/en/settings
 *   - MCP:      https://code.claude.com/docs/en/mcp
 */

// ---------------------------------------------------------------------------
// Core discovery patterns (used by files.ts find* functions)
// ---------------------------------------------------------------------------

/** CLAUDE.md and rule files */
export const CLAUDE_MD_PATTERNS = [
  '**/CLAUDE.md',
  '**/.claude/CLAUDE.md',
  '**/CLAUDE.local.md',
  '.claude/rules/**/*.md',
] as const;

/**
 * Files that, in a directory, make Claude Code read CLAUDE.md instead of AGENTS.md.
 * See findAgentsMdFiles() for how they gate AGENTS.md discovery.
 */
export const AGENTS_MD_BLOCKING_FILES = [
  'CLAUDE.md',
  '.claude/CLAUDE.md',
  'CLAUDE.local.md',
] as const;

/**
 * Skill directories (matched via SKILL.md presence).
 *
 * `.agents/skills` is where Codex and other Agent Skills clients read project skills.
 * It is listed first so that when `.claude/skills/<name>` is a symlink to
 * `.agents/skills/<name>`, the skill is reported under its real location.
 */
export const SKILL_PATTERNS = [
  '**/.agents/skills/*/SKILL.md',
  '**/.claude/skills/*/SKILL.md',
  'skills/*/SKILL.md',
] as const;

/**
 * Extra skill patterns used when a path is given explicitly, so `--path` can point at a
 * single skill folder or at a folder of skills such as `.agents/skills`.
 */
export const EXPLICIT_PATH_SKILL_PATTERNS = ['SKILL.md', '*/SKILL.md'] as const;

/** Agent files (flat .md files named after the agent) */
export const AGENT_PATTERNS = ['.claude/agents/*.md', 'agents/*.md'] as const;

/**
 * Output style markdown files.
 *
 * Flat files are the documented layout: "The file name becomes the style name unless you
 * set `name` in the frontmatter." Plugins ship them in an `output-styles/` directory.
 * The directory-per-style patterns are retained so existing nested trees keep validating.
 */
export const OUTPUT_STYLE_PATTERNS = [
  '.claude/output-styles/*.md',
  'output-styles/*.md',
  '.claude/output-styles/*/*.md',
  'output-styles/*/*.md',
] as const;

/** Settings configuration files */
export const SETTINGS_PATTERNS = ['.claude/settings.json', '.claude/settings.local.json'] as const;

/**
 * Hooks configuration files: a plugin's hooks/hooks.json, and Codex's project hooks file.
 * Claude Code project hooks live in settings.json.
 */
export const HOOKS_PATTERNS = ['hooks/hooks.json', '**/.codex/hooks.json'] as const;

/** MCP configuration files */
export const MCP_PATTERNS = ['.mcp.json', '.codex/config.toml'] as const;

/** LSP configuration files */
export const LSP_PATTERNS = ['.claude/lsp.json', '.lsp.json'] as const;

/** Plugin manifest files */
export const PLUGIN_PATTERNS = [
  'plugin.json',
  '.claude-plugin/plugin.json',
  '.codex-plugin/plugin.json',
] as const;

/**
 * Marketplace manifest files.
 * Owned by the Plugin validator, but described by MarketplaceMetadataSchema rather than
 * PluginManifestSchema — see PluginValidator.isSchemaExempt().
 */
export const MARKETPLACE_PATTERNS = ['.claude-plugin/marketplace.json'] as const;

/** Slash-command files */
export const COMMANDS_PATTERNS = ['.claude/commands/**/*', 'commands/**/*'] as const;

/**
 * Claude Approvals files: a policy file in any directory's .claude folder, and the
 * classifier definitions under the repository's .claude/classifiers/.
 */
export const APPROVALS_PATTERNS = [
  '**/.claude/approvals.yml',
  '**/.claude/approvals.yaml',
  '.claude/classifiers/*/def.yml',
] as const;

// ---------------------------------------------------------------------------
// Format command patterns (files the format pipeline should process)
// ---------------------------------------------------------------------------

/** Markdown files eligible for formatting */
export const FORMATTABLE_MARKDOWN = [
  '**/CLAUDE.md',
  '**/.claude/CLAUDE.md',
  '**/CLAUDE.local.md',
  '.claude/rules/**/*.md',
  '**/.agents/skills/*/SKILL.md',
  '**/.claude/skills/*/SKILL.md',
  'skills/*/SKILL.md',
  '.claude/agents/*.md',
  'agents/*.md',
  '.claude/output-styles/*.md',
  'output-styles/*.md',
  '.claude/output-styles/*/*.md',
  'output-styles/*/*.md',
  '.claude/commands/**/*.md',
] as const;

/** JSON files eligible for formatting */
export const FORMATTABLE_JSON = [
  '.claude/settings.json',
  '.claude/settings.local.json',
  'hooks/hooks.json',
  '.claude/lsp.json',
  '.mcp.json',
  'plugin.json',
  '.claude-plugin/plugin.json',
  '.claude-plugin/marketplace.json',
] as const;

/** YAML files eligible for formatting */
export const FORMATTABLE_YAML = ['.claude/**/*.{yaml,yml}'] as const;

/** Shell scripts eligible for formatting/linting */
export const FORMATTABLE_SHELL = [
  '.claude/**/*.sh',
  '.agents/skills/**/*.sh',
  'skills/**/*.sh',
  '.claude/skills/**/*.sh',
] as const;

// ---------------------------------------------------------------------------
// Watch command triggers (maps validator IDs to file suffix triggers)
// ---------------------------------------------------------------------------

/** Maps validator IDs to filename suffixes that trigger re-validation */
export const WATCH_TRIGGERS: Record<string, string[]> = {
  'claude-md': ['CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md', 'AGENTS.override.md'],
  skills: ['SKILL.md', '.sh', 'openai.yaml'],
  settings: ['settings.json', 'settings.local.json'],
  hooks: ['hooks.json', 'config.toml'],
  mcp: ['.mcp.json', 'config.toml'],
  plugin: ['plugin.json', 'marketplace.json'],
  agents: ['.md'],
  'output-styles': ['.md'],
  lsp: ['lsp.json'],
  commands: ['.md'],
  approvals: ['approvals.yml', 'approvals.yaml', 'def.yml', 'prompt.md'],
};

// ---------------------------------------------------------------------------
// Validator file patterns (used by ValidatorRegistry.register filePatterns)
// ---------------------------------------------------------------------------

/** Maps validator IDs to glob patterns for stdin filename matching */
export const VALIDATOR_FILE_PATTERNS: Record<string, string[]> = {
  'claude-md': [
    '**/CLAUDE.md',
    '**/.claude/CLAUDE.md',
    '**/CLAUDE.local.md',
    '**/AGENTS.md',
    '**/AGENTS.override.md',
    '**/.claude/rules/*.md',
    '**/.claude/rules/**/*.md',
  ],
  skills: SKILL_PATTERNS.flatMap((pattern) => [
    pattern,
    pattern.replace('SKILL.md', 'agents/openai.yaml'),
    pattern.replace('SKILL.md', '*.{sh,bash,py,js}'),
    pattern.replace('SKILL.md', 'scripts/**/*.{sh,bash,py,js}'),
  ]),
  hooks: ['hooks/hooks.json', '**/.codex/hooks.json', '**/.codex/config.toml'],
  mcp: ['**/.mcp.json', '**/.codex/config.toml'],
  settings: ['**/.claude/settings.json', '**/.claude/settings.local.json'],
  agents: ['**/.claude/agents/*.md', 'agents/*.md'],
  'output-styles': [
    '**/.claude/output-styles/*.md',
    'output-styles/*.md',
    '**/.claude/output-styles/*/*.md',
    'output-styles/*/*.md',
  ],
  plugin: ['**/plugin.json', '**/.claude-plugin/marketplace.json'],
  lsp: LSP_PATTERNS.map((pattern) => '**/' + pattern),
  commands: ['**/.claude/commands/**/*', 'commands/**/*'],
  approvals: [
    '**/.claude/approvals.yml',
    '**/.claude/approvals.yaml',
    '**/.claude/classifiers/*/def.yml',
  ],
};

// ---------------------------------------------------------------------------
// Init wizard detection paths (relative paths for existsSync checks)
// ---------------------------------------------------------------------------

/** Paths checked by the init wizard to detect existing project structure */
export const INIT_DETECTION_PATHS = {
  claudeDir: '.claude',
  skills: '.claude/skills',
  agentsSkills: '.agents/skills',
  codexDir: '.codex',
  codexPlugin: '.codex-plugin',
  agentsDir: '.agents',
  agentsMd: 'AGENTS.md',
  settings: '.claude/settings.json',
  hooks: 'hooks/hooks.json',
  agents: '.claude/agents',
  outputStyles: '.claude/output-styles',
  commands: '.claude/commands',
  mcp: '.mcp.json',
  plugin: 'plugin.json',
  claudeMd: 'CLAUDE.md',
  packageJson: 'package.json',
} as const;

/** Glob handles exclusions through its ignore option. Leave negative extglobs intact. */
export function splitGlobPatterns(patterns: string[]): { include: string[]; exclude: string[] } {
  const include: string[] = [];
  const exclude: string[] = [];
  for (const pattern of patterns) {
    if (pattern.startsWith('!') && !pattern.startsWith('!(')) exclude.push(pattern.slice(1));
    else include.push(pattern);
  }
  return { include, exclude };
}
