---
description: "Import chain is deeper than Claude Code follows"
---

# claude-md-import-depth-exceeded

<RuleHeader description="Import chain is deeper than Claude Code follows" severity="error" :fixable="false" :configurable="true" category="CLAUDE.md" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: yes

</llm-only>

[Instructions read by Claude Code](/validators/claude-md) · Enabled in recommended · [All rules in this category](/rules/overview#claude-md)

## Rule Details

Imported files can import other files, up to four hops from the CLAUDE.md that starts the chain. Claude Code doesn't load files past that, and nothing tells you they were skipped. This rule follows `@path` imports and reports a chain deeper than `maxDepth` (default: 4). With the default, CLAUDE.md can import A, which imports B, which imports C, which imports D. If D imports E, E is reported, because Claude Code would not load it.

### Incorrect

An import chain five hops deep

```markdown
# CLAUDE.md
@docs/a.md

# a.md imports b.md, b.md imports c.md,
# c.md imports d.md, d.md imports e.md --
# e.md is five hops away and is not loaded
```

### Correct

A flat import structure with minimal nesting

```markdown
# CLAUDE.md

@docs/git.md
@docs/testing.md
@docs/api.md
```

## How To Fix

Flatten the import hierarchy by importing files directly from the main CLAUDE.md instead of chaining imports through intermediate files. If files genuinely need to share content, extract the shared content into a common file imported by both.

## Options

Use these values in the rule’s `options` object. See [rule configuration](/guide/configuration#rules).

Default options:

```json
{
  "maxDepth": 4
}
```

Strict mode: limit to 3 levels of nesting:

```json
{
  "maxDepth": 3
}
```

## When Not To Use It

Keep this rule on, since Claude Code doesn't load files past four hops whatever the configuration. Lower `maxDepth` if you want to keep chains shallower than that.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "claude-md-import-depth-exceeded": "off"
  }
}
```

## Related Rules

- [`claude-md-import-circular`](/rules/claude-md/claude-md-import-circular)
- [`claude-md-import-missing`](/rules/claude-md/claude-md-import-missing)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/claude-md/claude-md-import-depth-exceeded.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/claude-md/claude-md-import-depth-exceeded.test.ts)

## Version

Available since: v0.2.0
