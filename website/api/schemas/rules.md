---
description: "Schema reference for .claude/rules/*.md YAML frontmatter including path-scoping patterns."
---

# Rules File Frontmatter

<SchemaRef
  validator="CLAUDE.md" validator-link="/validators/claude-md"
  docs="Path-specific rules" docs-link="https://code.claude.com/docs/en/memory#path-specific-rules"
/>

<llm-only>

[Validator](/validators/claude-md) · [Path-specific rules](https://code.claude.com/docs/en/memory#path-specific-rules)

</llm-only>

These files contain instructions for Claude Code. To configure claudelint checks, see [lint rules](/guide/configuration#rules).

Files in `.claude/rules/` can include YAML frontmatter to scope rules to specific file paths. Without a `paths` field, the rule applies to all files in the project.

## Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `paths` | string[] | no | Glob patterns to scope the rule to (min 1 pattern if present) |

## Example

```yaml
---
paths:
  - "src/**/*.ts"
  - "lib/**/*.js"
---

Always use strict TypeScript mode in source files.
```
