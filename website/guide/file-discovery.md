---
pageClass: file-reference
description: Find the paths claudelint searches in Claude Code projects, including nested packages, shared skills and ignored files.
---

# File Discovery

Run `npx --no claudelint check-all` from the project root. Use the table to find where claudelint looks for each file. To check one file type, [choose a validator](/validators/overview).

## File Type Reference

<!--@include: ../data/file-types.md-->

The root is the directory you check. Global user files are outside its scope. If a file is missing, check the path and [ignore patterns](#ignoring-files).

## Monorepo Support

claudelint supports monorepo-style projects where multiple packages each have their own Claude Code configuration. All `CLAUDE.md` and `CLAUDE.local.md` files are discovered recursively, and skills inside `.agents/skills/` and `.claude/skills/` are discovered within nested packages.

## Shared Skills

You can link `.claude/skills/<name>` to `.agents/skills/<name>`. claudelint follows the link and checks the skill once.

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
