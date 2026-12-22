---
description: "Combined project instructions exceed the Codex size limit"
---

# claude-md-codex-size

<RuleHeader description="Combined project instructions exceed the Codex size limit" severity="warn" :fixable="false" :configurable="true" category="CLAUDE.md" />

<llm-only>

Severity: warn · Recommended: warn · Fixable: no · Configurable: yes

</llm-only>

[Codex instructions](/validators/claude-md) · Enabled in recommended

## Rule Details

When `targets` includes `"codex"`, claudelint warns if project instructions exceed `maxBytes` (32 KiB by default). Codex may truncate the instructions closest to the working directory.

From the nearest `.git` root down, Codex takes the first nonempty file per folder, preferring `AGENTS.override.md` over `AGENTS.md`. Without a root, only the current folder counts. Global `~/.codex/AGENTS.md` and custom fallback filenames are excluded.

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

Trim the root `AGENTS.md` and move package-specific instructions into each package’s `AGENTS.md`. If you change `project_doc_max_bytes` in Codex, adjust `maxBytes` to match.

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

## Related Rules

- [`claude-md-size`](/rules/claude-md/claude-md-size)

## Further Reading

- [Codex: Custom instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)

## Resources

- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/claude-md/claude-md-codex-size.ts)
- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/claude-md/claude-md-codex-size.test.ts)

## Version

Available since: v0.14.0
