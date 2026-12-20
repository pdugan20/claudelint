---
description: ".claude/approvals.yml must match the Claude Approvals policy format"
---

# approvals-invalid-policy

<RuleHeader description=".claude/approvals.yml must match the Claude Approvals policy format" severity="error" :fixable="false" :configurable="false" category="Approvals" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code Approvals](/validators/approvals) · Enabled in recommended · [All rules in this category](/rules/overview#approvals)

## Rule Details

A policy file, `.claude/approvals.yml`, tells Claude Approvals who has to approve a pull request. This rule parses the file and checks it against the [policy file reference](https://code.claude.com/docs/en/approvals-policy): the top-level and rule keys, `verdict`, `override`, `findings`, and `reuse` shapes, the `mode`, `nested`, and `run` values, and the documented limits on file size, rules, overrides, patterns, and seats. The file or a rule can set `nested` to `overwrite`, `inherit`, or `bypass`. Unknown keys are errors, because Approvals refuses them. Values written as `"@name"` locals, and keys a rule copies with `use`, are accepted. Conditions are checked for type and length only. A file that reuses a node through a YAML anchor and alias is reported without further checks, because Approvals warns about aliases and they can multiply the work of checking the file.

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

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "approvals-invalid-policy": "off"
  }
}
```

## Related Rules

- [`approvals-invalid-classifier`](/rules/approvals/approvals-invalid-classifier)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/approvals/approvals-invalid-policy.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/approvals/approvals-invalid-policy.test.ts)

## Version

Available since: v0.12.0
