---
description: "Claude Code instruction files should stay below the per-file character limit"
---

# claude-md-size

<RuleHeader description="Claude Code instruction files should stay below the per-file character limit" severity="warn" :fixable="false" :configurable="true" category="CLAUDE.md" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: yes

</llm-only>

[Instructions read by Claude Code](/validators/claude-md) · Enabled in recommended

## Rule Details

**Claude Code** — claudelint warns when a `CLAUDE.md`, `CLAUDE.local.md`, rules file or shared `AGENTS.md` reaches `maxSize` characters, including content supplied through stdin or the API. The default of 40,000 matches the initial read limit for files loaded on demand with a 200K context window.

**Codex** — A [separate rule](https://claudelint.com/rules/claude-md/claude-md-codex-size) checks the combined size of project instructions in bytes.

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

Use `/doctor` to find text to trim, then move area-specific instructions into `.claude/rules/` files with `paths` frontmatter. Keep each file below the limit. Files referenced by `@path` still load with the parent.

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
