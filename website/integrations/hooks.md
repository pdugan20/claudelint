---
description: Run an optional claudelint check at Claude Code session start. Add it to project settings, preserve existing hooks and verify the command.
---

# Run claudelint at Claude Code startup

Use a `SessionStart` hook if your team wants a check when a session opens. To check hook definitions in Claude Code or Codex, see [Validate hooks](/validators/hooks). The [plugin dependency check](/integrations/claude-code-plugin) only checks the installed CLI.

## How it works

A project hook lives in `.claude/settings.json`, or `.claude/settings.local.json` for one user. A plugin can ship `hooks/hooks.json` at its root. See [Claude Code hook locations](https://code.claude.com/docs/en/hooks#hook-locations).

Use a command hook to run the same checks as the terminal. To review findings on demand, use the [plugin](/integrations/claude-code-plugin#in-claude-code) and run `/claudelint:validate-all` in a session.

## Quick setup

Use a project and an [installed CLI](/guide/getting-started) you trust. Run `npx --no claudelint check-all --help` and look for `--no-custom-rules`. If the flag is missing, leave the hook off until you upgrade. Version 0.18.0 lacks this option.

Try the startup command from the project root.

```bash
npx --no claudelint check-all --no-custom-rules --format compact
```

The `--no` option keeps npm from fetching a missing package. The `--no-custom-rules` option skips JavaScript and TypeScript modules in `.claudelint/rules/` and bypasses the cache. Project settings such as `targets` still apply.

If the config names a custom rule, the check exits with a configuration error. Use `--config <path>` to select a config with only built-in rules, or keep linting manual. Run [custom rules](/development/custom-rules) only after reviewing the code.

If the check works, run `npx --no claudelint init --yes --hooks` to add the hook to `.claude/settings.json`. This preserves your preset, ignores, npm scripts and existing settings. To use a different config or local settings, follow the manual steps instead.

## Manual setup

Add the following to your Claude Code project settings. If `hooks.SessionStart` already exists, append only the new group to its array. Preserve other settings, matchers and events. Check for an existing claudelint entry first.

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "npx --no claudelint check-all --no-custom-rules --format compact"
          }
        ]
      }
    ]
  }
}
```

For older setups, check for a file at `.claude/hooks/hooks.json`. Claude Code reads project hooks from settings. Move only the desired entry into settings and verify it before retiring an old file. Avoid rerunning initialization on an existing project.

## Verify the hook

1. Review the settings change. Confirm the command includes `--no-custom-rules` and that each existing hook still appears once.
2. Use `/hooks` in Claude Code to inspect `SessionStart`. Confirm the command and project scope.
3. Start a new session and check hook status. Run the same command in your terminal to see the full report.

On exit 0, Claude Code can use plain-text stdout as context. A lint failure can produce a nonzero hook status. Check the terminal for findings even if Claude says nothing. For structured responses, use [Claude Code's hook output format](https://code.claude.com/docs/en/hooks#sessionstart). Raw lint JSON has a different shape.

## Troubleshooting

### The hook does not run

From the project root, run `npm ls claude-code-lint` and the [startup command](#quick-setup). If both work, check `/hooks` for the project and event. If it runs twice, look for the same entry in project and local settings. To remove it, delete only the group you added.

### Too many warnings

Run the startup command in your terminal to find repeated rule IDs. To show only errors at startup, append `--quiet` to the hook command. Keep the full report in [CI](/integrations/ci) so the team can still review warnings.
