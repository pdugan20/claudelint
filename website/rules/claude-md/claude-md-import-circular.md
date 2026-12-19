---
description: "Circular import detected between Claude.md files"
---

# claude-md-import-circular

<RuleHeader description="Circular import detected between Claude.md files" severity="warn" :fixable="false" :configurable="false" category="CLAUDE.md" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Instructions read by Claude Code](/validators/claude-md) · Enabled in recommended · [All rules in this category](/rules/overview#claude-md)

## Rule Details

When CLAUDE.md files use `@path` imports to include other files, it is possible to create circular dependencies where file A imports file B, which imports file A again. This would cause infinite recursion during import resolution. This rule walks the full import tree, tracking each file in the chain. If a file appears twice in the same import path, a circular dependency is reported. The rule also detects self-imports where a file imports itself.

### Incorrect

File A imports file B, which imports file A (circular)

```markdown
# docs/api.md

API guidelines.

@docs/auth.md

# docs/auth.md

Auth guidelines.

@docs/api.md
```

A file that imports itself

```markdown
# docs/style.md

Style guidelines.

@docs/style.md
```

### Correct

A linear import chain with no cycles

```markdown
# CLAUDE.md

@docs/api.md
@docs/auth.md
```

## How To Fix

Remove the import that creates the cycle. Reorganize shared content into a separate file that both files can import independently, or merge the circularly dependent files into a single file.

## Options

This rule does not have any configuration options.

## When Not To Use It

There is no reason to disable this rule. Circular imports always indicate a structural problem that should be resolved.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "claude-md-import-circular": "off"
  }
}
```

## Related Rules

- [`claude-md-import-missing`](/rules/claude-md/claude-md-import-missing)
- [`claude-md-import-depth-exceeded`](/rules/claude-md/claude-md-import-depth-exceeded)
- [`claude-md-import-read-failed`](/rules/claude-md/claude-md-import-read-failed)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/claude-md/claude-md-import-circular.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/claude-md/claude-md-import-circular.test.ts)

## Version

Available since: v0.2.0
