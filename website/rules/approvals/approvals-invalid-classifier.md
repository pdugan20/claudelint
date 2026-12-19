---
description: "Classifier def.yml must match the Claude Approvals definition format"
---

# approvals-invalid-classifier

<RuleHeader description="Classifier def.yml must match the Claude Approvals definition format" severity="error" :fixable="false" :configurable="false" category="Approvals" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code Approvals](/validators/approvals) · Enabled in recommended · [All rules in this category](/rules/overview#approvals)

## Rule Details

A custom classifier lives in `.claude/classifiers/<name>/def.yml`. This rule checks the definition against the [classifier reference](https://code.claude.com/docs/en/approvals-classifiers#classifier-definition-file-keys): the required `version`, `description`, and `model`, a `prompt` key or a `prompt.md` beside `def.yml`, output names and values, input ranges and `merge` values, the `tools` entries, and `budget`. It also checks the 64 KiB size limit. A definition that reuses a node through a YAML anchor and alias is reported without further checks.

### Incorrect

A definition with no model and a reserved output value

```yaml
version: 1
description: "How risky is this change to ship?"
prompt: "Rate how risky this change is."
outputs:
  risk: { type: ordinal, values: [low, error, high] }
```

### Correct

The documented change_risk classifier

```yaml
version: 1
description: "How risky is this change to ship?"
model: opus
prompt: "Rate how risky this change is to ship."
outputs:
  risk: { type: ordinal, values: [low, medium, high] }
```

## How To Fix

Correct the key or value named in the message, using the [classifier reference](https://code.claude.com/docs/en/approvals-classifiers#classifier-definition-file-keys).

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "approvals-invalid-classifier": "off"
  }
}
```

## Related Rules

- [`approvals-invalid-policy`](/rules/approvals/approvals-invalid-policy)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/approvals/approvals-invalid-classifier.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/approvals/approvals-invalid-classifier.test.ts)

## Version

Available since: v0.12.0
