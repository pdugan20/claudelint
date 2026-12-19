---
pageClass: file-reference
description: Find which Claude Code and Codex files claudelint checks, where it looks and which command to run.
---

# File discovery

Run `npx claudelint check-all` at the project root to check all supported files. For a single file type, find its command below. For example, `npx claudelint validate-claude-md` checks instructions for the [agents you select](/guide/configuration#targets).

## File type reference

<!--@include: ../data/file-types.md-->

The root is the directory you're checking. Global user files in `~/.claude/` and `~/.codex/` are outside the project check. If a file is missing from the results, check your [targets](/guide/configuration#targets), the path and your [ignore patterns](#ignoring-files).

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
