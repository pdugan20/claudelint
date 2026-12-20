# Claude Code File Type Taxonomy

Complete reference for all configuration files in the Claude Code ecosystem. Use this to understand what each file does, where it lives, and how files relate to each other.

## Core Configuration

### CLAUDE.md (Project Instructions)

| Property | Value |
|----------|-------|
| **Location** | Project root, `.claude/CLAUDE.md`, `CLAUDE.local.md`, subdirectories, `~/.claude/CLAUDE.md` |
| **Format** | Markdown with optional `@path` imports |
| **Purpose** | Project instructions and conventions for Claude |
| **Validated by** | `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-claude-md` |

**Loading:**

- `~/.claude/CLAUDE.md` applies to every project on the machine.
- The project's `CLAUDE.md` or `.claude/CLAUDE.md`, and `CLAUDE.local.md`, load in every session.
- A subdirectory's CLAUDE.md loads when Claude works with files in that folder.

**Key features:**

- `@path` imports, such as `@docs/git.md`, load another file along with this one
- Path-scoped rules via `.claude/rules/*.md` with `paths` frontmatter
- Claude Code recommends under 200 lines per file. claudelint's `claude-md-size` reports files at or over 40,000 characters

### .claude/settings.json (Permissions & Config)

| Property | Value |
|----------|-------|
| **Location** | `.claude/settings.json` (shared), `.claude/settings.local.json` (personal) |
| **Format** | JSON |
| **Purpose** | Permissions, environment variables, hooks, MCP servers |
| **Validated by** | `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-settings` |

**Key sections:**

- `permissions` - Tool access rules (allow/deny patterns)
- `env` - Environment variables passed to Claude
- `hooks` - Event-triggered scripts
- `mcpServers` - MCP server configuration (alternative to .mcp.json)

### .mcp.json (MCP Server Configuration)

| Property | Value |
|----------|-------|
| **Location** | Project root |
| **Format** | JSON |
| **Purpose** | Model Context Protocol server definitions |
| **Validated by** | `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-mcp` |

**Server types:** stdio, sse, http, websocket

## Skills

### SKILL.md (Skill Definition)

| Property | Value |
|----------|-------|
| **Location** | `.claude/skills/<name>/SKILL.md` or `skills/<name>/SKILL.md` |
| **Format** | Markdown with YAML frontmatter |
| **Purpose** | Define reusable skill with instructions for Claude |
| **Validated by** | `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-skills` |

**Required frontmatter:** `name`, `description`
**Optional frontmatter:** `version`, `tags`, `dependencies`, `allowed-tools`, `model`, `context`, `agent`

**Progressive disclosure hierarchy:**

1. YAML frontmatter (metadata only)
2. SKILL.md body (core instructions, under 500 lines)
3. `references/` directory (detailed content, templates, examples)

### Skill Reference Files

| Property | Value |
|----------|-------|
| **Location** | `<skill-dir>/references/*.md` |
| **Format** | Markdown |
| **Purpose** | Detailed supporting content for progressive disclosure |
| **Validated by** | Referenced via `skill-referenced-file-not-found` rule |

## Agents

### Agent Files (Subagent Definitions)

| Property | Value |
|----------|-------|
| **Location** | `.claude/agents/<name>.md` or `agents/<name>.md` in a plugin |
| **Format** | Markdown with YAML frontmatter |
| **Purpose** | Define autonomous agent with system prompt and tool access |
| **Validated by** | `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-agents` |

**Required frontmatter:** `name`, `description`
**Optional frontmatter:** `model`, `tools`, `skills`, `hooks`

## Output Styles

### Output Style Files

| Property | Value |
|----------|-------|
| **Location** | `.claude/output-styles/<name>.md` or `output-styles/<name>.md` in a plugin |
| **Format** | Markdown with YAML frontmatter |
| **Purpose** | Custom output formatting rules for Claude responses |
| **Validated by** | `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-output-styles` |

## Plugin

### plugin.json (Plugin Manifest)

| Property | Value |
|----------|-------|
| **Location** | `.claude-plugin/plugin.json` at the plugin root |
| **Format** | JSON |
| **Purpose** | Declare plugin components for Claude Code plugin system |
| **Validated by** | `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-plugin` |

**Declares:** skills, agents, hooks, commands, MCP servers

### Commands (Deprecated)

| Property | Value |
|----------|-------|
| **Location** | `.claude/commands/<name>.md` (deprecated) |
| **Format** | Markdown |
| **Purpose** | Legacy slash commands (migrate to skills) |
| **Validated by** | `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-commands` |

## Rules Files

### .claude/rules/*.md (Scoped Rules)

| Property | Value |
|----------|-------|
| **Location** | `.claude/rules/`, including subfolders, and `~/.claude/rules/` |
| **Format** | Markdown with optional `paths` frontmatter |
| **Purpose** | Topic-specific instructions that Claude Code loads on its own, without an import |
| **Validated by** | Part of `node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-claude-md` |

**Frontmatter example:**

```yaml
---
paths:
  - "**/*.{ts,tsx}"
---
```

Rules with `paths` load only when Claude is working with matching files. Rules without `paths` load at launch, like CLAUDE.md.

## Configuration

### .claudelintrc.json (Linter Config)

| Property | Value |
|----------|-------|
| **Location** | Project root |
| **Format** | JSON |
| **Purpose** | Configure claudelint rule severity and options |
| **Validated by** | Self-validating |

**Example:**

```json
{
  "rules": {
    "skill-body-too-long": { "severity": "warn", "options": { "maxLines": 600 } },
    "skill-missing-changelog": "off"
  }
}
```

## File Relationships

```text
CLAUDE.md
├── @path ──> other files loaded with it (for example @README.md)
├── references ──> .claude/settings.json (permissions, hooks)
└── references ──> .mcp.json (MCP servers)

.claude/rules/*.md
└── loaded on their own: at launch, or for matching paths

plugin.json
├── declares ──> skills/*/SKILL.md
├── declares ──> agents/*.md
├── declares ──> hooks (in settings or plugin)
└── declares ──> commands (deprecated)

SKILL.md
├── links ──> references/*.md (supporting content)
├── cross-refs ──> ../other-skill/SKILL.md (See Also)
└── declares ──> allowed-tools, dependencies

.claude/settings.json
├── configures ──> permissions (tool access)
├── configures ──> hooks (event triggers)
├── configures ──> env (environment variables)
└── alternative to ──> .mcp.json (MCP servers)
```

## Discovery Order

When Claude Code starts a session, it discovers configuration in this order:

1. `~/.claude/CLAUDE.md` (user global)
2. `CLAUDE.md` or `.claude/CLAUDE.md` (project)
3. `.claude/settings.json` (permissions and hooks)
4. `.mcp.json` or settings MCP section (MCP servers)
5. `plugin.json` (plugin components)
6. `.claude/skills/*/SKILL.md` and `skills/*/SKILL.md` (skills)
7. `.claude/agents/*.md` and plugin `agents/*.md` (agents)
8. `.claude/output-styles/*.md` and plugin `output-styles/*.md` (output styles)
