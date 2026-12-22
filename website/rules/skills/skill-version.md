---
description: "Skill versions must follow semantic versioning"
---

# skill-version

<RuleHeader description="Skill versions must follow semantic versioning" severity="error" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Skill files](/validators/skills) · Enabled in recommended

## Rule Details

The optional `version` field in `SKILL.md` uses semantic versioning. A complete version includes major, minor and patch numbers. A prerelease suffix such as `-beta.1` is valid. A leading `v` or a missing patch number triggers an error.

### Incorrect

Version missing the patch number

```yaml
---
name: deploy-app
version: "1.0"
---
```

Version with a leading v

```yaml
---
name: deploy-app
version: v1.0.0
---
```

### Correct

Standard semantic version

```yaml
---
name: deploy-app
version: 1.0.0
---
```

Prerelease version

```yaml
---
name: deploy-app
version: 0.3.1-beta.1
---
```

## How To Fix

Use a complete version such as `1.0.0` or omit the field.

## Related Rules

- [`skill-name`](/rules/skills/skill-name)
- [`skill-model`](/rules/skills/skill-model)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-version.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-version.test.ts)

## Version

Available since: v0.2.0
