---
description: "CLAUDE.md has too many sections making it hard to navigate"
---

# claude-md-content-too-many-sections

<RuleHeader description="CLAUDE.md has too many sections making it hard to navigate" severity="warn" :fixable="false" :configurable="true" category="CLAUDE.md" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: yes

</llm-only>

[Project instructions](/validators/claude-md) · Enabled in recommended · [All rules in this category](/rules/overview#claude-md)

## Rule Details

Large CLAUDE.md files with many sections become difficult for both humans and Claude Code to navigate. When the number of markdown headings exceeds the configured threshold (default: 40), this rule warns that the file should be reorganized. Headings inside fenced code examples are excluded from the count. The recommended approach is to move topics into files under `.claude/rules/`, which Claude Code loads without an import. Give a file `paths` frontmatter when its instructions apply to specific files, so it loads only for them. This keeps each file focused and easier to maintain. The rule only checks top-level CLAUDE.md files and the AGENTS.md files Claude Code reads in their place, not files already in the `.claude/rules/` directory.

### Incorrect

A CLAUDE.md with too many sections (over 40 headings)

```markdown
# Project Instructions

## Git Workflow
...

## Code Style
...

## Testing
...

## API Guidelines
...

## Database
...

## Auth
...

## Logging
...

## Error Handling
...

## Deployment
...

## Monitoring
...

## Security
...

## Performance
...

## Accessibility
...

## i18n
...

## CI/CD
...

## Docker
...

## Kubernetes
...

## AWS
...

## Terraform
...

## Documentation
...

## Reviews
...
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

Move topics into files in the `.claude/rules/` directory, such as git instructions into `.claude/rules/git.md`. Claude Code loads rules files on its own, so CLAUDE.md doesn't import them. Add `paths` frontmatter to a rules file whose instructions apply only to some files, so it loads only when Claude works with them.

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

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "claude-md-content-too-many-sections": "off"
  }
}
```

## Related Rules

- [`claude-md-import-missing`](/rules/claude-md/claude-md-import-missing)
- [`claude-md-size`](/rules/claude-md/claude-md-size)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/claude-md/claude-md-content-too-many-sections.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/claude-md/claude-md-content-too-many-sections.test.ts)

## Version

Available since: v0.2.0
