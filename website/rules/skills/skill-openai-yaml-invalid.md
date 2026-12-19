---
description: "A skill's agents/openai.yaml is invalid"
---

# skill-openai-yaml-invalid

<RuleHeader description="A skill's agents/openai.yaml is invalid" severity="error" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Codex skill metadata](/validators/skills) · Enabled in recommended · [All rules in this category](/rules/overview#skills)

## Rule Details

A skill can include `agents/openai.yaml` to set its display name, description, icons and brand color in ChatGPT and Codex, whether Codex may invoke it without being asked (`policy.allow_implicit_invocation`), and the tools it depends on. This rule checks that the file is a single valid YAML document, that each documented field has the right type (strings, and a boolean for `allow_implicit_invocation`), that `dependencies.tools` is a list, and that `icon_small` and `icon_large` point to files that exist. Icon paths are resolved from the skill folder, as in the documented example `./assets/small-logo.svg`. The file is checked whenever it exists, whatever your `targets`, since only ChatGPT and Codex read it.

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

Fix the YAML syntax or the field reported. Quote strings, use true or false for `allow_implicit_invocation`, and check icon paths from the skill folder.

## Options

This rule does not have any configuration options.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "skill-openai-yaml-invalid": "off"
  }
}
```

## Related Rules

- [`skill-openai-yaml-unknown-keys`](/rules/skills/skill-openai-yaml-unknown-keys)

## Further Reading

- [Codex: Build skills, optional metadata](https://learn.chatgpt.com/docs/build-skills)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-openai-yaml-invalid.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-openai-yaml-invalid.test.ts)

## Version

Available since: v0.14.0
