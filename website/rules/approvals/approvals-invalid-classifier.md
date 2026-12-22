---
description: "Classifier def.yml must match the Claude Approvals definition format"
---

# approvals-invalid-classifier

<RuleHeader description="Classifier def.yml must match the Claude Approvals definition format" severity="error" :fixable="false" :configurable="false" category="Approvals" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code Approvals](/validators/approvals) · Enabled in recommended

## Rule Details

A classifier’s `.claude/classifiers/<name>/def.yml` needs `version`, `description`, `model` and either a `prompt` field or a sibling `prompt.md`. The definition can be up to 64 KiB.

claudelint checks outputs, input ranges, merge settings, tools and budget. A YAML alias that reuses a node stops further checks.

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

## Related Rules

- [`approvals-invalid-policy`](/rules/approvals/approvals-invalid-policy)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/approvals/approvals-invalid-classifier.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/approvals/approvals-invalid-classifier.test.ts)

## Version

Available since: v0.12.0
