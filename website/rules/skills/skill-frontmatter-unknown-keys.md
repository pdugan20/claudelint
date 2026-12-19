---
description: "Unknown key in SKILL.md frontmatter"
---

# skill-frontmatter-unknown-keys

<RuleHeader description="Unknown key in SKILL.md frontmatter" severity="warn" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: warn · Recommended: off · Fixable: no · Configurable: no

</llm-only>

[Skill files](/validators/skills) · Off in recommended · [All rules in this category](/rules/overview#skills)

## Rule Details

Accepted keys depend on the `targets` in your configuration:

- **Every target**: the [Agent Skills specification](https://agentskills.io/specification) fields `name`, `description`, `license`, `compatibility`, `metadata` and `allowed-tools`, plus claudelint's own `version` and `tags`.
- **Claude Code**: also Claude Code's fields, such as `argument-hint`, `disable-model-invocation`, `user-invocable`, `model`, `context`, `agent`, `effort`, `hooks`, `paths` and `shell`.

Codex reads only the specification's fields. When Codex is the only target, a Claude Code field is reported as one Codex ignores. Any other key is reported as unknown: agents ignore it, so a typo in a field name goes unnoticed and the intended setting never takes effect.

### Incorrect

Frontmatter with a typo in a key name

```yaml
---
name: deploy
description: Deploys the application
contxt: fork
---
```

Frontmatter with a completely unknown key

```yaml
---
name: deploy
description: Deploys the application
author: Jane Doe
---
```

### Correct

Frontmatter using only recognized keys

```yaml
---
name: deploy
description: Deploys the application
allowed-tools:
  - Bash
---
```

Arbitrary values belong under metadata, which every client accepts

```yaml
---
name: deploy
description: Deploys the application
metadata:
  author: Jane Doe
---
```

## How To Fix

Check for typos in the field name. Move custom values under `metadata`. For a Claude Code field in a skill for Codex, remove it, or add "claude-code" to `targets` if the skill is also used in Claude Code.

## Options

This rule does not have any configuration options.

## Configure this rule

To enable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "skill-frontmatter-unknown-keys": "warn"
  }
}
```

## Related Rules

- [`skill-description`](/rules/skills/skill-description)
- [`skill-allowed-tools`](/rules/skills/skill-allowed-tools)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-frontmatter-unknown-keys.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-frontmatter-unknown-keys.test.ts)

## Version

Available since: v0.3.0
