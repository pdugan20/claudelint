---
description: "The allowed-tools field accepts a string or a list of strings"
---

# skill-allowed-tools

<RuleHeader description="The allowed-tools field accepts a string or a list of strings" severity="error" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Skill files](/validators/skills) · Enabled in recommended

## Rule Details

The optional `allowed-tools` field in `SKILL.md` accepts a string or a YAML list of strings. A single tool such as `Bash` is valid. A mapping or a list containing numbers or booleans fails the format check.

### Incorrect

Mapping where a tool name or list is expected

```yaml
---
name: deploy
description: Deploys the app
allowed-tools: {Bash: true}
---
```

### Correct

One tool as a string

```yaml
---
name: deploy
description: Deploys the app
allowed-tools: Bash
---
```

Valid allowed-tools array

```yaml
---
name: deploy
description: Deploys the app
allowed-tools:
  - Bash
  - Read
  - Write
---
```

## How To Fix

Write a single tool name as a string or list the tools as separate YAML strings.

## Related Rules

- [`skill-allowed-tools-not-used`](/rules/skills/skill-allowed-tools-not-used)
- [`skill-mcp-tool-qualified-name`](/rules/skills/skill-mcp-tool-qualified-name)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-allowed-tools.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-allowed-tools.test.ts)

## Version

Available since: v0.2.0
