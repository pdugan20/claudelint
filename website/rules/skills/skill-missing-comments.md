---
description: "Deprecated. A comment count does not show whether a script is clear."
---

# skill-missing-comments

<RuleHeader description="Deprecated. A comment count does not show whether a script is clear." severity="off" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: off · Recommended: off · Fixable: no · Configurable: no

[Skill files](/validators/skills)

</llm-only>

## Rule Details

This rule asked for a comment in any shell script longer than 10 lines. Any comment passed, so it rewarded filler, and comments that go stale mislead both people and agents. Use clear names, and describe what a script does and how to run it in SKILL.md. The ID remains available until v2.

## How To Fix

Remove `skill-missing-comments` from your configuration. No replacement is required.

## Related Rules

- [`skill-missing-shebang`](/rules/skills/skill-missing-shebang)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-missing-comments.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-missing-comments.test.ts)

## Version

Available since: v0.2.0
