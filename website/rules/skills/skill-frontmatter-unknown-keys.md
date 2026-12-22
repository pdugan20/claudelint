---
description: "Unknown key in SKILL.md frontmatter"
---

# skill-frontmatter-unknown-keys

<RuleHeader description="Unknown key in SKILL.md frontmatter" severity="warn" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: warn · Recommended: off · Fixable: no · Configurable: no

</llm-only>

[Skill files](/validators/skills) · Off in recommended

## Rule Details

All targets accept [Agent Skills fields](https://agentskills.io/specification) such as `name`, `description` and `allowed-tools`. claudelint also accepts `version` and `tags`.

**Claude Code** — Including `"claude-code"` in `targets` enables extra keys such as `argument-hint`, `model` and `hooks`.

**Codex** — With only `"codex"` selected, claudelint flags Claude Code extensions because Codex ignores them. Unrecognized keys can hide spelling mistakes.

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

Correct misspelled keys and move custom values under `metadata`. Remove Claude Code extensions from Codex-only skills, or include `"claude-code"` in `targets` for shared skills.

## Related Rules

- [`skill-description`](/rules/skills/skill-description)
- [`skill-allowed-tools`](/rules/skills/skill-allowed-tools)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-frontmatter-unknown-keys.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-frontmatter-unknown-keys.test.ts)

## Version

Available since: v0.3.0
