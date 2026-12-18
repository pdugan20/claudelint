---
description: Understand how claudelint automatically discovers Claude Code and Codex configuration files across project layouts, monorepos, and plugin directories.
---

# File Discovery

claudelint automatically discovers project-level and plugin-level Claude Code and Codex configuration files using predefined glob patterns. Global user configurations (`~/.claude/` and `~/.codex/`) are out of scope.

Discovery respects `.claudelintignore`, `.gitignore` patterns, and always excludes `node_modules/` and `.git/`.

## File Type Reference

| File Type | Locations | Validator | Recursive |
|---|---|---|---|
| CLAUDE.md | `CLAUDE.md`, `.claude/CLAUDE.md`, `CLAUDE.local.md` | claude-md | Yes (`**/`) |
| AGENTS.md | `AGENTS.md`, `.claude/AGENTS.md`, only when no `CLAUDE.md` applies ([details](/validators/claude-md#agents-md)) | claude-md | Yes (`**/AGENTS.md`) |
| Codex instructions | `AGENTS.override.md` or `AGENTS.md` in each folder, when `targets` includes `"codex"` ([details](/validators/claude-md#codex)) | claude-md | Yes |
| Rules | `.claude/rules/**/*.md` | claude-md | Yes |
| Skills | `.agents/skills/<name>/SKILL.md`, `.claude/skills/<name>/SKILL.md`, `skills/<name>/SKILL.md` | skills | Yes (`**/`) for `.agents/` and `.claude/` |
| Agents | `.claude/agents/<name>.md`, `agents/<name>.md` | agents | No |
| Output Styles | `.claude/output-styles/<name>/*.md`, `output-styles/<name>/*.md` | output-styles | No |
| Settings | `.claude/settings.json`, `.claude/settings.local.json` | settings | No |
| Hooks | `hooks/hooks.json` (plugin, auto-loaded), `.codex/hooks.json`, and hooks files a plugin's Codex settings name ([details](/validators/hooks#claude-code-and-codex)) | hooks | Yes (`**/`) for `.codex/hooks.json` |
| MCP | `.mcp.json`, `.codex/config.toml` ([details](/validators/mcp#codex-config-toml)) | mcp | Yes (`**/`) |
| LSP | `.claude/lsp.json`, `.lsp.json` | lsp | No |
| Plugin | `plugin.json`, `.claude-plugin/plugin.json`, `.codex-plugin/plugin.json` ([details](/validators/plugin#portable-and-codex-manifests)) | plugin | No |
| Commands | `.claude/commands/**/*`, `commands/**/*` | commands | Yes |
| Approvals | `.claude/approvals.yml` (or `.yaml`), `.claude/classifiers/<name>/def.yml` | approvals | Yes (`**/`) for policy files |

Recursive patterns (`**/`) find files in nested directories, supporting monorepo layouts where packages have their own `.claude/` directories.

## Monorepo Support

claudelint supports monorepo-style projects where multiple packages each have their own Claude Code configuration. All `CLAUDE.md` and `CLAUDE.local.md` files are discovered recursively, and skills inside `.agents/skills/` and `.claude/skills/` are discovered within nested packages.

## Shared Skills

Codex and other Agent Skills clients read project skills from `.agents/skills/`. A common layout keeps each skill there and links `.claude/skills/<name>` (or the whole `.claude/skills` folder) to it for Claude Code. claudelint follows the links and checks each skill once, reporting it at its `.agents/skills/` location.

For workspace detection, config inheritance, and per-package validation, see [Monorepo Support](/integrations/monorepos).

## Plugin File Discovery

When building a Claude Code plugin, files use a different directory structure at the plugin root:

```text
my-plugin/
  .claude-plugin/
    plugin.json                     # Plugin manifest
  skills/
    my-skill/SKILL.md               # Plugin skill
  agents/
    my-agent.md                     # Plugin agent
  hooks/
    hooks.json                      # Plugin hooks
  output-styles/
    concise/style.md                # Plugin output style
  commands/
    deploy.md                       # Plugin command
```

claudelint detects both the standard `.claude/` project structure and the plugin root structure. See [Plugin Manifest: Auto-discovery](/api/schemas/plugin#auto-discovery) for how Claude Code loads plugin config files.

## Ignoring Files

### .claudelintignore

Create a `.claudelintignore` file in your project root using `.gitignore` syntax:

```text
# Ignore build artifacts
dist/
build/

# Ignore a specific CLAUDE.md
packages/legacy/CLAUDE.md

# Ignore all files in a directory
experiments/**
```

Syntax rules:

- `#` for comments
- `*` matches any characters except `/`
- `**` matches any characters including `/`
- Trailing `/` matches directories
- Blank lines are ignored

Default ignores (always applied): `node_modules/**`, `.git/**`, `dist/**`, `build/**`.

You can also add patterns in your config file with the `ignorePatterns` field:

```json
{
  "ignorePatterns": ["**/*.generated.ts", ".cache/", "coverage/"]
}
```

### .gitignore

Patterns in `.gitignore` are also respected automatically. Files matched by `.gitignore` will not be discovered.
