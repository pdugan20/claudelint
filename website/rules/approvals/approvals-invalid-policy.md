---
description: ".claude/approvals.yml must match the Claude Approvals policy format"
---

# approvals-invalid-policy

<RuleHeader description=".claude/approvals.yml must match the Claude Approvals policy format" severity="error" :fixable="false" :configurable="false" category="Approvals" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code Approvals](/validators/approvals) · Enabled in recommended

## Rule Details

Claude Approvals rejects unknown keys, missing requirements and out-of-range values in `.claude/approvals.yml`. claudelint checks policy structure and limits, including the 448 KiB file limit.

Local `"@name"` references and keys inherited through `use` are allowed. Conditions are checked only for type and length. A YAML alias that reuses a node stops further validation.

### Incorrect

A misspelled key and a verdict without seats

```yaml
version: 1
rules:
  - purpose: "A change takes two people."
    path: ["**"]
    verdict: { claude: comments }
```

### Correct

A rule that asks for two people

```yaml
version: 1
rules:
  - purpose: "A change takes two people."
    paths: ["**"]
    verdict: { claude: comments, seats: 2 }
```

## How To Fix

Correct the key or value named in the message, using the [policy file reference](https://code.claude.com/docs/en/approvals-policy).

## Related Rules

- [`approvals-invalid-classifier`](/rules/approvals/approvals-invalid-classifier)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/approvals/approvals-invalid-policy.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/approvals/approvals-invalid-policy.test.ts)

## Version

Available since: v0.12.0
