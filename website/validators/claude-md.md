---
description: Validate your CLAUDE.md files for size limits, import integrity, circular imports, and content structure using claudelint's CLAUDE.md validator rules.
---

# CLAUDE.md Validator

The CLAUDE.md validator checks your project's CLAUDE.md files for correctness, size limits, import integrity, and content structure.

## What It Checks

- File size, against Claude Code's per-file limit of 40,000 characters
- `@path` import syntax and referenced file existence
- Circular import detection
- Import depth limits (max 5 levels)
- YAML frontmatter in `.claude/rules/*.md` files
- `paths` glob pattern validity

## AGENTS.md

Claude Code reads `AGENTS.md` as project instructions when a repository has no `CLAUDE.md`. The validator applies the same rules to the `AGENTS.md` files Claude Code reads by default:

- When the project root or any directory above it has a `CLAUDE.md`, `.claude/CLAUDE.md`, or `CLAUDE.local.md`, Claude Code reads those instead, and no `AGENTS.md` is validated. Your own `~/.claude/CLAUDE.md` doesn't count.
- Otherwise the validator checks the root `AGENTS.md` and `.claude/AGENTS.md`, and each subdirectory `AGENTS.md` whose directory has none of those three files of its own.
- Files under a `.agents/` directory, `AGENTS.local.md`, and `AGENTS.override.md` are never read, so they aren't validated.

These follow Claude Code's default **Project instructions** setting, which reads `CLAUDE.md` files, or `AGENTS.md` files when no `CLAUDE.md` applies. An `AGENTS.md` that a `CLAUDE.md` imports is checked through that import. See [AGENTS.md](https://code.claude.com/docs/en/memory#agents-md) in the Claude Code docs.

If your team sets **Project instructions** to read both files, set `"instructionFiles": "claude-md-and-agents-md"` in your [configuration](/guide/configuration#instruction-files). The validator then checks every `AGENTS.md` Claude Code reads, alongside the `CLAUDE.md` files. It skips an `AGENTS.md` that a validated `CLAUDE.md` symlinks to, because that content is already validated as the `CLAUDE.md`.

### Codex

When your [configuration](/guide/configuration#targets) lists `"codex"` in `targets`, the validator also checks the files Codex reads, following [Custom instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md):

- In each folder, `AGENTS.override.md`, or `AGENTS.md` when there's no override. Empty files are skipped, as Codex skips them.
- These are checked whether or not a `CLAUDE.md` exists, so a Codex-first repository with a `CLAUDE.md` that points Claude Code at `AGENTS.md` still gets its `AGENTS.md` files checked.
- Files inside dot-folders such as `.claude/` and `.agents/` aren't included.
- [`claude-md-codex-size`](/rules/claude-md/claude-md-codex-size) adds up the files Codex combines from the project root down to each folder and warns when they're over Codex's 32 KiB default.

Your global `~/.codex/AGENTS.md` and custom file names from Codex's `project_doc_fallback_filenames` setting aren't checked.

## Rules

This validator includes <RuleCount category="claude-md" /> rules. See the [CLAUDE.md rules category](/rules/claude-md/claude-md-content-too-many-sections) for the complete list.

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard
  rule-id="claude-md-size"
  description="Instruction file is over Claude Code's per-file size limit (40,000 characters by default)"
  severity="warning"
  category="CLAUDE.md"
  link="/rules/claude-md/claude-md-size"
  :configurable="true"
/>

<RuleCard
  rule-id="claude-md-import-missing"
  description="Imported file does not exist at the specified path"
  severity="error"
  category="CLAUDE.md"
  link="/rules/claude-md/claude-md-import-missing"
/>

<RuleCard
  rule-id="claude-md-import-circular"
  description="Circular import chain detected between files"
  severity="error"
  category="CLAUDE.md"
  link="/rules/claude-md/claude-md-import-circular"
/>

<RuleCard
  rule-id="claude-md-file-not-found"
  description="CLAUDE.md file not found in expected location"
  severity="error"
  category="CLAUDE.md"
  link="/rules/claude-md/claude-md-file-not-found"
/>

</div>

## CLI Usage

```bash
# Validate CLAUDE.md files only
claudelint validate-claude-md

# With verbose output
claudelint validate-claude-md --verbose

# With auto-fix
claudelint validate-claude-md --fix
```

## Plugin Skill

If you have the [claudelint plugin](/integrations/claude-code-plugin) installed, you can run this validator inside Claude Code with `/validate-instructions` or by asking "Is my CLAUDE.md ok?"

## See Also

- [Claude Code Memory](https://code.claude.com/docs/en/memory) - Official CLAUDE.md documentation
- [Configuration](/guide/configuration) - Customize rule severity
- [Troubleshooting](/guide/troubleshooting) - Common issues
