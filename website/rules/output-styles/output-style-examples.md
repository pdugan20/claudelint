---
description: "Deprecated. Output style frontmatter has no examples field."
---

# output-style-examples

<RuleHeader description="Deprecated. Output style frontmatter has no examples field." severity="off" :fixable="false" :configurable="false" category="Output Styles" />

<llm-only>

Severity: off · Recommended: off · Fixable: no · Configurable: no

</llm-only>

[Claude Code Output Styles](/validators/output-styles) · Off in recommended

## Rule Details

The output style schema has no `examples` field. This rule never validated examples. You can include examples in the Markdown body of an output style. The ID remains available until v2.

## How To Fix

Remove `output-style-examples` from your configuration. No replacement is required.

## Related Rules

- [`output-style-name`](/rules/output-styles/output-style-name)
- [`output-style-description`](/rules/output-styles/output-style-description)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/output-styles/output-style-examples.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/output-styles/output-style-examples.test.ts)

## Version

Available since: v0.2.0
