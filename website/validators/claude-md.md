---
description: Validate your CLAUDE.md files for size limits, import integrity, circular imports, and content structure using claudelint's CLAUDE.md validator rules.
---

# CLAUDE.md Validator

The CLAUDE.md validator checks your project's CLAUDE.md files for correctness, size limits, import integrity, and content structure.

## What It Checks

- File size limits (40,000 characters by default)
- `@import` directive syntax and referenced file existence
- Circular import detection
- Import depth limits (up to four hops)
- YAML frontmatter in `.claude/rules/*.md` files
- `paths` glob pattern validity

## Rules

<!--@include: ../data/featured/claude-md.md-->

## AGENTS.md

Claude Code can use `AGENTS.md` when no project `CLAUDE.md` applies. See [instruction file settings](/guide/configuration#instruction-files) for projects that use both.

## CLI Usage

```bash
npx claudelint validate-claude-md
npx claudelint validate-claude-md --verbose
```

## Plugin Skill

With the [claudelint plugin](/integrations/claude-code-plugin) installed, run `/claudelint:validate-instructions` in Claude Code.

## See Also

- [Claude Code Memory](https://code.claude.com/docs/en/memory) - Official CLAUDE.md documentation
- [Configuration](/guide/configuration) - Customize rule severity
- [Troubleshooting](/guide/troubleshooting) - Common issues
