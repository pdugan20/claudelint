---
description: Validate Claude Code and Codex hooks files for schema compliance, valid event names, hook types, script file existence, and matcher pattern syntax.
---

# Hooks Validator

The Hooks validator checks hooks configuration files for schema compliance, event validity, and script references. It discovers `hooks/hooks.json` at a plugin root, `.codex/hooks.json` in any folder, the inline `[hooks]` tables in `.codex/config.toml`, and the hooks files a plugin's Codex settings point to.

## What It Checks

- hooks.json schema validation
- Valid event names (PreToolUse, PostToolUse, SessionStart, etc.)
- Hook type correctness
- Script file existence
- Matcher pattern syntax

## Claude Code and Codex

Claude Code and Codex use the same hooks file shape, with different events and handler types. Each file is checked for the agents that read it:

| File | Read by | Checked against |
|---|---|---|
| `hooks/hooks.json` in a Claude Code plugin | Claude Code | Claude Code's events and handlers |
| `.codex/hooks.json`, and `hooks/hooks.json` in a Codex or portable plugin | Codex | Codex's events (such as `PreModelRequest` and `Interrupt`), `command` and `mcp_tool` handlers, and its timeout limits |
| `[[hooks.<Event>]]` tables in `.codex/config.toml` | Codex | Codex's format, as for `.codex/hooks.json`. `command_windows` is accepted as TOML's spelling of `commandWindows`, and the `[hooks.state]` trust records Codex writes are skipped |
| A file named in a plugin's `extensions["com.openai"].hooks` or `.codex-plugin/plugin.json` `hooks` | Codex | Codex's format |
| `hooks/hooks.json` in a plugin with both manifests | Both | An event either agent runs is accepted |

In Codex files, [`hooks-missing-script`](/rules/hooks/hooks-missing-script) checks the script a command runs when its path starts with `${PLUGIN_ROOT}` or `$(git rev-parse --show-toplevel)`. Relative paths aren't checked, because Codex runs hooks from the session folder.

## Rules

This validator includes <RuleCount category="hooks" /> rules. See the [Hooks rules category](/rules/hooks/hooks-invalid-config) for the complete list.

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px; margin: 16px 0;">

<RuleCard
  rule-id="hooks-missing-script"
  description="Hook references a command script that does not exist"
  severity="error"
  category="Hooks"
  link="/rules/hooks/hooks-missing-script"
/>

<RuleCard
  rule-id="hooks-invalid-event"
  description="Hook uses an unrecognized event name"
  severity="error"
  category="Hooks"
  link="/rules/hooks/hooks-invalid-event"
/>

<RuleCard
  rule-id="hooks-invalid-config"
  description="hooks.json does not match the expected schema"
  severity="error"
  category="Hooks"
  link="/rules/hooks/hooks-invalid-config"
/>

</div>

## CLI Usage

```bash
claudelint validate-hooks
claudelint validate-hooks --verbose
```

## Plugin Skill

If you have the [claudelint plugin](/integrations/claude-code-plugin) installed, you can run this validator inside Claude Code with `/validate-hooks` or by asking "Why is my hook not firing?"

## See Also

- [Claude Code Hooks](https://code.claude.com/docs/en/hooks) - Official hooks documentation
- [Claude Code Hooks Integration](/integrations/hooks) - Using hooks with claudelint
