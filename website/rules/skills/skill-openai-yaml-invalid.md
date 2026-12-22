---
description: "A skill's agents/openai.yaml is invalid"
---

# skill-openai-yaml-invalid

<RuleHeader description="A skill's agents/openai.yaml is invalid" severity="error" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Codex skill metadata](/validators/skills) · Enabled in recommended

## Rule Details

ChatGPT and Codex read `agents/openai.yaml` for display settings, invocation policy and tool dependencies. Use one YAML document with string interface values, a boolean `policy.allow_implicit_invocation` and a list for `dependencies.tools`.

Local `icon_small` and `icon_large` paths must exist relative to the skill folder. This check runs regardless of `targets`.

### Incorrect

A string where Codex expects a boolean

```yaml
policy:
  allow_implicit_invocation: "no"
```

An icon file that does not exist

```yaml
interface:
  icon_small: "./assets/missing.svg"
```

### Correct

Display metadata, an invocation policy and an MCP dependency

```yaml
interface:
  display_name: "Release notes"
  short_description: "Drafts release notes from merged PRs"
policy:
  allow_implicit_invocation: false
dependencies:
  tools:
    - type: "mcp"
      value: "github"
```

## How To Fix

Correct the reported field, using `true` or `false` for the invocation policy. Check icon paths from the skill folder, such as `./assets/small-logo.svg`.

## Related Rules

- [`skill-openai-yaml-unknown-keys`](/rules/skills/skill-openai-yaml-unknown-keys)

## Further Reading

- [Codex: Build skills, optional metadata](https://learn.chatgpt.com/docs/build-skills)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-openai-yaml-invalid.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-openai-yaml-invalid.test.ts)

## Version

Available since: v0.14.0
