---
description: "Skills with unrestricted Bash access should require explicit invocation"
---

# skill-side-effects-without-disable-model

<RuleHeader description="Skills with unrestricted Bash access should require explicit invocation" severity="warn" :fixable="false" :configurable="false" category="Skills" />

<llm-only>

Severity: warn · Recommended: off · Fixable: no · Configurable: no

</llm-only>

[Skill files](/validators/skills) · Off in recommended

## Rule Details

A skill that lists `Bash` or `Bash(*)` in `allowed-tools` can run arbitrary shell commands while active. claudelint warns if Claude Code can invoke that skill automatically.

A scoped entry such as `Bash(npm run *)` limits which commands the skill can run and passes this check.

### Incorrect

Unscoped Bash without disable-model-invocation

```yaml
---
name: deploy-app
description: Deploys the application
allowed-tools:
  - Bash
  - Read
---
```

Bash(*) is equivalent to unscoped Bash

```yaml
---
name: run-anything
description: Runs arbitrary commands
allowed-tools:
  - Bash(*)
---
```

### Correct

Unscoped Bash with disable-model-invocation

```yaml
---
name: deploy-app
description: Deploys the application
disable-model-invocation: true
allowed-tools:
  - Bash
  - Read
---
```

Scoped Bash — restricted to specific commands

```yaml
---
name: lint-code
description: Runs the linter
allowed-tools:
  - Bash(npm run lint*)
---
```

## How To Fix

Restrict `Bash` to the commands the skill needs, or set `disable-model-invocation: true` so users start it explicitly with `/skill-name`.

## Related Rules

- [`skill-allowed-tools`](/rules/skills/skill-allowed-tools)
- [`skill-dangerous-command`](/rules/skills/skill-dangerous-command)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/skills/skill-side-effects-without-disable-model.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/skills/skill-side-effects-without-disable-model.test.ts)

## Version

Available since: v0.2.0
