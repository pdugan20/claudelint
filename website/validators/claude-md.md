---
description: Check CLAUDE.md and AGENTS.md instructions, Claude Code imports and Codex overrides and size limits.
---

# Instructions for Claude Code and Codex

Run `npx claudelint validate-claude-md` for either agent. Choose the [targets](/guide/configuration#targets) your project uses.

| Reader | Which instructions count | Default size check |
|---|---|---|
| Claude Code (default) | `CLAUDE.md`, `.claude/CLAUDE.md`, `CLAUDE.local.md` and eligible `AGENTS.md` files | 40,000 characters per file |
| Codex | The first nonempty `AGENTS.override.md` or `AGENTS.md` in each directory on a path | 32 KiB across the path |

With both targets, one `AGENTS.md` can be checked for both readers.

## What it checks

Claude Code checks include missing `@path` imports, circular references and [import depth](/rules/claude-md/claude-md-import-depth-exceeded) beyond four hops. The validator also checks YAML frontmatter and `paths` patterns in [`.claude/rules/` files](/api/schemas/rules).

## AGENTS.md

Claude Code reads `AGENTS.md` as project instructions when a repository has no `CLAUDE.md`. The validator applies the same rules to the `AGENTS.md` files Claude Code reads by default:

- When the project root or any directory above it has a `CLAUDE.md`, `.claude/CLAUDE.md`, or `CLAUDE.local.md`, Claude Code reads those instead. An explicit import can still bring `AGENTS.md` into the check. Your own `~/.claude/CLAUDE.md` doesn't count.
- Otherwise the validator checks the root `AGENTS.md` and `.claude/AGENTS.md`, and each subdirectory `AGENTS.md` whose directory has none of those three files of its own.
- Automatic fallback skips files under `.agents/`, as well as `AGENTS.local.md` and `AGENTS.override.md`. An explicit import can name `AGENTS.override.md`.

These follow Claude Code's default **Project instructions** setting, which reads `CLAUDE.md` files, or `AGENTS.md` files when no `CLAUDE.md` applies. A `CLAUDE.md` can import `AGENTS.md` directly or through another file. The validator checks the imported `AGENTS.md` even if Claude Code is the only target. The API and stdin use the same reader selection for unsaved instructions. See [AGENTS.md](https://code.claude.com/docs/en/memory#agents-md) in the Claude Code docs.

If your team sets **Project instructions** to read both files, set `"instructionFiles": "claude-md-and-agents-md"` in your [configuration](/guide/configuration#instruction-files). The validator then checks every `AGENTS.md` Claude Code reads, alongside the `CLAUDE.md` files. It skips an `AGENTS.md` that a validated `CLAUDE.md` symlinks to, because that content is already validated as the `CLAUDE.md`.

### Codex

When your [configuration](/guide/configuration#targets) lists `"codex"` in `targets`, the validator also checks the files Codex reads, following [Custom instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md):

- In each folder, claudelint checks `AGENTS.override.md` first. If it is empty or missing, it looks for a nonempty `AGENTS.md`.
- These are checked whether or not a `CLAUDE.md` exists, so a Codex-first repository with a `CLAUDE.md` that points Claude Code at `AGENTS.md` still gets its `AGENTS.md` files checked.
- Files inside dot-folders such as `.claude/` and `.agents/` aren't included.
- [`claude-md-codex-size`](/rules/claude-md/claude-md-codex-size) adds up the files Codex combines from the project root down to each folder and warns when they're over Codex's 32 KiB default.

Your global `~/.codex/AGENTS.md` and custom file names from Codex's `project_doc_fallback_filenames` setting aren't checked.

## Rules

<!--@include: ../data/featured/claude-md.md-->

## CLI usage

```bash
npx claudelint validate-claude-md
```

Add `--verbose` for more detail. To preview automatic fixes across the project, use [`check-all --fix-dry-run`](/guide/auto-fix).

## Run `validate-instructions` with the plugin {#plugin-skill}

With the [plugin](/integrations/claude-code-plugin) installed, use `/claudelint:validate-instructions` in Claude Code or `$validate-instructions` in Codex.

## See Also

- [Claude Code Memory](https://code.claude.com/docs/en/memory) - Official CLAUDE.md documentation
- [Configuration](/guide/configuration) - Customize rule severity
- [Troubleshooting](/guide/troubleshooting) - Common issues
