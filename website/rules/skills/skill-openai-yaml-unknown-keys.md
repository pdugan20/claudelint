---
description: "Unknown key in a skill's agents/openai.yaml"
---

# skill-openai-yaml-unknown-keys

<RuleHeader description="Unknown key in a skill's agents/openai.yaml" severity="warn" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: no

</llm-only>

[Codex skill metadata](/validators/skills) · Enabled in recommended

## Rule Details

An unknown key in `agents/openai.yaml` can leave a skill setting unused. claudelint checks keys at every level, including `interface`, `policy` and each entry in `dependencies.tools`. For example, `allow_implicit_invokation` is a misspelling of `allow_implicit_invocation`.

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

## Related Rules

- [`skill-openai-yaml-invalid`](/rules/skills/skill-openai-yaml-invalid)

## Further Reading

- [Codex skill metadata](https://learn.chatgpt.com/docs/build-skills)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-openai-yaml-unknown-keys.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-openai-yaml-unknown-keys.test.ts)

## Version

Available since: v0.14.0
