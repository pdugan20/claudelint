---
description: "Project instructions Codex reads here are over its combined size limit"
---

# claude-md-codex-size

<RuleHeader description="Project instructions Codex reads here are over its combined size limit" severity="warn" :fixable="false" :configurable="true" category="CLAUDE.md" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: yes

</llm-only>

[Codex instructions](/validators/claude-md) · Enabled in recommended · [All rules in this category](/rules/overview#claude-md)

## Rule Details

Codex reads one instruction file per folder, AGENTS.override.md or else AGENTS.md, from the project root down to the folder it works in, and joins them. It stops adding files once the combined size reaches `project_doc_max_bytes`, 32 KiB by default, so the instructions closest to the work are the ones cut. This rule adds up that chain for each instruction file Codex reads and reports it when the total is over `maxBytes`. The project root is the nearest folder with a `.git` entry; without one, Codex reads only the current folder.

The rule runs only when `targets` in your claudelint configuration includes `"codex"`. Your global `~/.codex/AGENTS.md` and fallback file names set in Codex's configuration are not counted.

### Incorrect

A root AGENTS.md and a package AGENTS.md that add up to more than 32 KiB

```markdown
# AGENTS.md (20 KiB)
...

# packages/api/AGENTS.md (15 KiB)
...

<!-- Working in packages/api, Codex reads 35 KiB and drops the end -->
```

### Correct

Shared instructions at the root, kept short, with package details nearby

```markdown
# AGENTS.md (8 KiB)
...

# packages/api/AGENTS.md (10 KiB)
...
```

## How To Fix

Trim the root AGENTS.md, which every folder inherits, and move instructions that only matter in one package into that package's AGENTS.md. Move multi-step procedures into skills, which load only when used. If your team raises `project_doc_max_bytes` in Codex's configuration, set `maxBytes` to match.

## Options

Use these values in the rule’s `options` object. See [rule configuration](/guide/configuration#rules).

Default options:

```json
{
  "maxBytes": 32768
}
```

Match a Codex configuration with project_doc_max_bytes = 65536:

```json
{
  "maxBytes": 65536
}
```

## When Not To Use It

Turn it off if your team doesn't use Codex. It only runs when Codex is in `targets`.

## Configure this rule

To disable this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "claude-md-codex-size": "off"
  }
}
```

## Related Rules

- [`claude-md-size`](/rules/claude-md/claude-md-size)

## Further Reading

- [Codex: Custom instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/claude-md/claude-md-codex-size.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/claude-md/claude-md-codex-size.test.ts)

## Version

Available since: v0.14.0
