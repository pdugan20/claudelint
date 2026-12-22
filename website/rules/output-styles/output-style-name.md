---
description: "Output style name must be a string when specified"
---

# output-style-name

<RuleHeader description="Output style name must be a string when specified" severity="error" :fixable="false" :configurable="false" category="Output Styles" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code Output Styles](/validators/output-styles) · Enabled in recommended

## Rule Details

An output style can supply a display name in the `name` field. The field is optional and accepts a string, including spaces and uppercase letters. Lists and mappings are invalid. The separate directory-matching rule covers legacy layouts.

### Incorrect

A list in the `name` field

```markdown
---
name: [concise, prose]
---
```

### Correct

A valid string

```markdown
---
name: Concise Prose
---
```

## How To Fix

Write `name` as a single string or omit the field.

## Related Rules

- [`output-style-description`](/rules/output-styles/output-style-description)
- [`output-style-examples`](/rules/output-styles/output-style-examples)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/output-styles/output-style-name.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/output-styles/output-style-name.test.ts)

## Version

Available since: v0.2.0
