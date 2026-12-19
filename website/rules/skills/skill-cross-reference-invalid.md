---
description: "Cross-reference points to non-existent skill"
---

# skill-cross-reference-invalid

<RuleHeader description="Cross-reference points to non-existent skill" severity="warn" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Skill files](/validators/skills) · Enabled in recommended · [All rules in this category](/rules/overview#skills)

## Rule Details

Skills can link to other skills using relative markdown links (e.g., `[Other Skill](../other/SKILL.md)`). This rule checks that each cross-reference target actually exists on disk. Broken cross-references mislead users and the AI model, leading to confusion when referenced skills cannot be found. The rule matches markdown link syntax with relative paths ending in `SKILL.md`.

### Incorrect

Link to a skill that does not exist

```markdown
---
name: deploy
description: Deploys the application
---

## See Also

- [Build Skill](../build/SKILL.md)
```

### Correct

Link to a skill that exists on disk

```markdown
---
name: deploy
description: Deploys the application
---

## See Also

- [Test Skill](../test/SKILL.md)
```

## How To Fix

Verify the relative path in the markdown link points to an existing SKILL.md file. Fix any typos in the path or remove the link if the referenced skill was deleted.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "skill-cross-reference-invalid": "off"
  }
}
```

## Related Rules

- [`skill-referenced-file-not-found`](/rules/skills/skill-referenced-file-not-found)
- [`skill-reference-not-linked`](/rules/skills/skill-reference-not-linked)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-cross-reference-invalid.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-cross-reference-invalid.test.ts)

## Version

Available since: v0.3.0
