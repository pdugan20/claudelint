---
description: "Import path contains a circular or excessive symlink chain"
---

# claude-md-rules-circular-symlink

<RuleHeader description="Import path contains a circular or excessive symlink chain" severity="error" :fixable="false" :configurable="true" category="CLAUDE.md" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: yes

</llm-only>

[Claude Code rules files](/validators/claude-md) · Enabled in recommended · [All rules in this category](/rules/overview#claude-md)

## Rule Details

The rule follows the links in an import path. A repeated path indicates a cycle. A chain longer than `maxSymlinkDepth` (100 by default) gets a separate depth diagnostic. An operating system limit can also prevent the path from resolving. Missing targets are reported by `claude-md-import-missing`.

### Incorrect

An import that resolves to a circular symlink

```markdown
# CLAUDE.md

@docs/shared.md

# Where shared.md is a symlink:
# docs/shared.md -> ../other/shared.md -> ../docs/shared.md
```

### Correct

An import that resolves to a regular file or a non-circular symlink

```markdown
# CLAUDE.md

@docs/coding-standards.md
```

## How To Fix

Remove or recreate the symlink so it points to the correct target without creating a cycle. Use `ls -la` to inspect the symlink chain and `readlink -f` to see the final resolved path. Replace the circular symlink with a regular file or a symlink that terminates at a real file.

## Options

Use these values in the rule’s `options` object. See [rule configuration](/guide/configuration#rules).

Default options:

```json
{
  "maxSymlinkDepth": 100
}
```

Allow up to 50 symlink hops:

```json
{
  "maxSymlinkDepth": 50
}
```

## When Not To Use It

Disable this rule only if your project does not use symlinks for any imported files.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "claude-md-rules-circular-symlink": "off"
  }
}
```

## Related Rules

- [`claude-md-import-circular`](/rules/claude-md/claude-md-import-circular)
- [`claude-md-import-missing`](/rules/claude-md/claude-md-import-missing)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/claude-md/claude-md-rules-circular-symlink.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/claude-md/claude-md-rules-circular-symlink.test.ts)

## Version

Available since: v0.2.0
