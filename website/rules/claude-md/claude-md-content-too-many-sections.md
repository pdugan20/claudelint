---
description: "Instruction file exceeds the configured heading limit"
---

# claude-md-content-too-many-sections

<RuleHeader description="Instruction file exceeds the configured heading limit" severity="warn" :fixable="false" :configurable="true" category="CLAUDE.md" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: yes

</llm-only>

[Project instructions](/validators/claude-md) · Enabled in recommended

## Rule Details

More than `maxSections` headings in a `CLAUDE.md` or `AGENTS.md` file trigger a warning. The default is 40. Headings inside fenced code blocks and files under `.claude/rules/` are excluded.

A long list of headings can make project instructions difficult to navigate.

### Incorrect

Four headings with `maxSections` set to 3

```markdown
# Project

## Setup

## Testing

## Deployment
```

### Correct

A short CLAUDE.md, with topics in .claude/rules/ files that Claude Code loads on its own

```markdown
# Project Instructions

## Overview

Brief project description.

## Build and Test

- `npm test` runs the suite

<!-- Also loaded: .claude/rules/git.md, .claude/rules/testing.md, and
.claude/rules/api.md with paths: "src/api/**" -->
```

## How To Fix

Move Claude Code topics into separate files in `.claude/rules/`, which load without imports. Add `paths` frontmatter for instructions that apply only to matching files.

## Options

Use these values in the rule’s `options` object. See [rule configuration](/guide/configuration#rules).

Default options:

```json
{
  "maxSections": 40
}
```

Allow up to 30 sections before warning:

```json
{
  "maxSections": 30
}
```

Strict mode: warn after 10 sections:

```json
{
  "maxSections": 10
}
```

## When Not To Use It

Disable this rule if your project intentionally maintains a single large CLAUDE.md file and the team finds the flat structure easier to manage.

## Related Rules

- [`claude-md-import-missing`](/rules/claude-md/claude-md-import-missing)
- [`claude-md-size`](/rules/claude-md/claude-md-size)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/claude-md/claude-md-content-too-many-sections.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/claude-md/claude-md-content-too-many-sections.test.ts)

## Version

Available since: v0.2.0
