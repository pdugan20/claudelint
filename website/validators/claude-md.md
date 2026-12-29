---
description: Validate your CLAUDE.md files for size limits, import integrity, circular imports, and content structure using claudelint's CLAUDE.md validator rules.
---

# CLAUDE.md Validator

The validator checks instruction size, imports, file references and structure.

**Claude Code** — A 200K context window loads the first 40,000 characters of each on-demand instruction file initially. The limit is higher with a 1M window. Claude Code also warns about long instructions at startup and in `/status`. Its [memory guide](https://code.claude.com/docs/en/memory#my-claude-md-is-too-large) recommends keeping each `CLAUDE.md` under 200 lines.

**Codex** — The default project budget is 32 KiB across the files Codex combines. Set `maxBytes` to match `project_doc_max_bytes` if your project uses a different limit.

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
npx --no claudelint validate-claude-md
npx --no claudelint validate-claude-md --verbose
```

## Plugin Skill

With the [claudelint plugin](/integrations/claude-code-plugin) installed, run `/claudelint:validate-instructions` in Claude Code.

## See Also

- [Claude Code Memory](https://code.claude.com/docs/en/memory) - Official CLAUDE.md documentation
- [Configuration](/guide/configuration) - Customize rule severity
- [Troubleshooting](/guide/troubleshooting) - Common issues
