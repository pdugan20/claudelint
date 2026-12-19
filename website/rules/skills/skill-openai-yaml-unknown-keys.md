---
description: "Unknown key in a skill's agents/openai.yaml"
---

# skill-openai-yaml-unknown-keys

<RuleHeader description="Unknown key in a skill's agents/openai.yaml" severity="warn" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Codex skill metadata](/validators/skills) · Enabled in recommended · [All rules in this category](/rules/overview#skills)

## Rule Details

Codex's docs describe these keys in `agents/openai.yaml`: `interface` (`display_name`, `short_description`, `icon_small`, `icon_large`, `brand_color`, `default_prompt`), `policy` (`allow_implicit_invocation`) and `dependencies.tools` entries (`type`, `value`, `description`, `transport`, `url`). This rule reports any other key, at any depth, so a typo such as `allow_implicit_invokation` is caught.

### Incorrect

A misspelled policy key

```yaml
policy:
  allow_implicit_invokation: false
```

### Correct

Documented keys only

```yaml
policy:
  allow_implicit_invocation: false
```

## How To Fix

Correct the spelling, or remove the key if ChatGPT and Codex do not support it.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "skill-openai-yaml-unknown-keys": "off"
  }
}
```

## Related Rules

- [`skill-openai-yaml-invalid`](/rules/skills/skill-openai-yaml-invalid)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-openai-yaml-unknown-keys.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-openai-yaml-unknown-keys.test.ts)

## Version

Available since: v0.14.0
