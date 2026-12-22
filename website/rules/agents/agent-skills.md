---
description: "Agent skills must be an array of skill names"
---

# agent-skills

<RuleHeader description="Agent skills must be an array of skill names" severity="error" :fixable="false" :configurable="false" category="Agents" />

<llm-only>

Severity: error · Recommended: error · Fixable: no · Configurable: no

</llm-only>

[Claude Code subagents](/validators/agents) · Enabled in recommended

## Rule Details

The `skills` field in agent frontmatter takes a YAML list of skill names. Each item must be a string, even if the list contains only one name. The separate `agent-skills-not-found` rule checks whether the referenced skills exist.

### Incorrect

Skills as a single string instead of array

```yaml
---
name: deploy-agent
description: Handles deployment pipelines
skills: run-tests
---
```

Skills with non-string entries

```yaml
---
name: deploy-agent
description: Handles deployment pipelines
skills:
  - 42
  - true
---
```

### Correct

Skills as a valid array of skill names

```yaml
---
name: deploy-agent
description: Handles deployment pipelines
skills:
  - run-tests
  - deploy
---
```

## How To Fix

List each skill name under `skills` with a leading dash. Quote names that YAML could interpret as numbers or booleans.

## Related Rules

- [`agent-skills-not-found`](/rules/agents/agent-skills-not-found)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/agents/agent-skills.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/agents/agent-skills.test.ts)

## Version

Available since: v0.2.0
