---
description: "Instruction file is over Claude Code's per-file size limit"
---

# claude-md-size

<RuleHeader description="Instruction file is over Claude Code's per-file size limit" severity="warn" :fixable="false" :configurable="true" category="CLAUDE.md" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: yes

</llm-only>

[Instructions read by Claude Code](/validators/claude-md) · Enabled in recommended · [All rules in this category](/rules/overview#claude-md)

## Rule Details

With a 200K context window, Claude Code reads only the first 40,000 characters of a subdirectory CLAUDE.md or a rules file that loads on demand, and the rest stays out of context unless Claude chooses to read it. The limit is higher with a 1M context window. Claude Code also warns at startup and in `/status` when an instruction file is over the recommended length, and its docs suggest keeping each CLAUDE.md under 200 lines.

This rule counts the characters in the content being linted, including stdin and unsaved API input, and reports files at or above `maxSize` (40,000 by default). It checks every CLAUDE.md, CLAUDE.local.md and rules file, and each AGENTS.md claudelint validates. Codex has its own budget for AGENTS.md: it stops adding project instruction files once their combined size reaches `project_doc_max_bytes`, 32 KiB by default.

Splitting a file with `@path` imports doesn't help, because imported files load with the file that imports them.

### Incorrect

A CLAUDE.md over 40,000 characters with every area of the codebase inlined

```markdown
# CLAUDE.md

<!-- 40,000+ characters -->
## Coding Standards
...(thousands of lines)...
## API Conventions
...(thousands of lines)...
## Database Migrations
...(thousands of lines)...
```

### Correct

CLAUDE.md keeps the instructions every session needs

```markdown
# Project instructions

Core project instructions go here.
```

.claude/rules/api-conventions.md holds area-specific instructions and loads only when Claude works with matching files. The frontmatter must start on the first line

```markdown
---
paths:
  - "src/api/**"
---

# API conventions

API conventions go here.
```

## How To Fix

Move instructions that matter for only part of the codebase into rules files in `.claude/rules/` with a `paths` field, so they load only when Claude works with matching files. Trim content Claude can work out from the codebase, such as directory layouts and dependency lists. Claude Code's `/doctor` command proposes trims for a checked-in CLAUDE.md. Each rules file has its own limit, so keep each one under it too.

## Options

Use these values in the rule’s `options` object. See [rule configuration](/guide/configuration#rules).

Default options:

```json
{
  "maxSize": 40000
}
```

Warn early, at 30,000 characters:

```json
{
  "maxSize": 30000
}
```

Allow up to 150,000 characters when every session uses a 1M context window:

```json
{
  "maxSize": 150000
}
```

## When Not To Use It

If every session uses a 1M context window, raise `maxSize` to that window's limit instead of turning the rule off.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "claude-md-size": "off"
  }
}
```

## Related Rules

- [`claude-md-content-too-many-sections`](/rules/claude-md/claude-md-content-too-many-sections)
- [`claude-md-paths`](/rules/claude-md/claude-md-paths)

## Further Reading

- [Claude Code: My CLAUDE.md is too large](https://code.claude.com/docs/en/memory#my-claude-md-is-too-large)
- [Codex: Custom instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/claude-md/claude-md-size.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/claude-md/claude-md-size.test.ts)

## Version

Available since: v0.2.0
