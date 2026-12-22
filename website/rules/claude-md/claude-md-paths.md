---
description: "Rule file paths must be a non-empty list of non-empty strings"
---

# claude-md-paths

<RuleHeader description="Rule file paths must be a non-empty list of non-empty strings" severity="error" :fixable="false" :configurable="false" category="CLAUDE.md" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code rules files](/validators/claude-md) · Enabled in recommended

## Rule Details

The optional `paths` field in `.claude/rules/` frontmatter determines which files a rule applies to. When specified, it must contain a non-empty array of non-empty strings, typically glob patterns.

Files without `paths` pass this check.

### Incorrect

Paths as a string instead of an array

```markdown
---
paths: src/**/*.ts
---

TypeScript coding standards.
```

Empty paths array

```markdown
---
paths: []
---

These guidelines apply to nothing.
```

Paths array with an empty string

```markdown
---
paths:
  - ""
---

Guidelines with invalid path.
```

### Correct

Paths as a properly formatted array

```markdown
---
paths:
  - src/**/*.ts
  - src/**/*.tsx
---

TypeScript coding standards.
```

## How To Fix

List each pattern as a YAML array item under `paths`. Remove blank entries or omit `paths` if the rule applies everywhere.

## Related Rules

- [`claude-md-glob-pattern-backslash`](/rules/claude-md/claude-md-glob-pattern-backslash)
- [`claude-md-glob-pattern-too-broad`](/rules/claude-md/claude-md-glob-pattern-too-broad)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/claude-md/claude-md-paths.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/claude-md/claude-md-paths.test.ts)

## Version

Available since: v0.2.0
