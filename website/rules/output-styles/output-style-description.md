---
description: "Output style description must be a string when specified"
---

# output-style-description

<RuleHeader description="Output style description must be a string when specified" severity="error" :fixable="false" :configurable="false" category="Output Styles" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code Output Styles](/validators/output-styles) · Enabled in recommended

## Rule Details

The optional `description` field in output style frontmatter accepts a string. A short phrase or a first-person sentence is valid. A YAML list or mapping triggers a type error.

### Incorrect

A list in the `description` field

```markdown
---
description: [brief, direct]
---
```

### Correct

A valid string

```markdown
---
description: Brief
---
```

## How To Fix

Write `description` as a single string or omit the field.

## Related Rules

- [`output-style-name`](/rules/output-styles/output-style-name)
- [`output-style-examples`](/rules/output-styles/output-style-examples)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/output-styles/output-style-description.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/output-styles/output-style-description.test.ts)

## Version

Available since: v0.2.0
