---
description: Install the claudelint plugin in Claude Code or Codex, verify the CLI and run a skill in your project.
---

# Claude Code plugin

Run `/claudelint:validate-all` in Claude Code to check your project without leaving the conversation. The plugin uses the [same CLI](/guide/getting-started) as your terminal. You can also [install it in Codex](#in-codex).

## Install the plugin {#installation}

### Prerequisites

Run these commands from the project root. Skip the first one if you already installed the CLI.

```bash
npm install --save-dev claude-code-lint
npm ls claude-code-lint
```

Look for `claude-code-lint` and its version. The plugin finds the project install, including a copy at the workspace root. If the project has no copy, it checks for a global npm installation. You can inspect that with `npm ls -g claude-code-lint`. You can leave `PATH` unchanged.

The skill can look up the CLI path and version automatically. Before approving execution, confirm that the path points to the package you installed from a trusted source. A project's own files can claim any package name and version. If you cannot verify the install, decline the command. The skill will report that validation did not run.

### In Claude Code

In a Claude Code session, add the marketplace once, then install the plugin.

```text
/plugin marketplace add pdugan20/plugins
/plugin install claudelint@patrick-plugins
```

Open `/plugin` to check that claudelint is enabled. Run `/claudelint:validate-all`.

### In Codex

In your terminal, add the marketplace once, then install the plugin.

```bash
codex plugin marketplace add pdugan20/plugins
codex plugin add claudelint@patrick-plugins
codex plugin list
```

Look for claudelint in the list. In Codex, run `$validate-all`.

## Verify coverage {#configuration}

Check the file count in the result. If the project has a configuration, use the installed CLI to run `claudelint print-config --format table`. For Codex instructions, look for `codex` under **Targets**. Without a configuration, the instruction reader defaults to Claude Code. [Choose your agents](/guide/configuration#targets) to change this.

A successful check of `.codex/config.toml` alone does not tell you whether `AGENTS.md` was checked.

## Skills

Use `/claudelint:` followed by the skill name in Claude Code, or `$` followed by the name in Codex. For example, run `/claudelint:validate-instructions` or `$validate-instructions`. Each link opens the skill’s instructions.

| Skill | What it does |
|---|---|
| [`validate-all`](https://github.com/pdugan20/claudelint/blob/main/skills/validate-all/SKILL.md) | Check the whole project. |
| [`validate-instructions`](https://github.com/pdugan20/claudelint/blob/main/skills/validate-instructions/SKILL.md) | Check CLAUDE.md and AGENTS.md for the selected readers. |
| [`validate-skills`](https://github.com/pdugan20/claudelint/blob/main/skills/validate-skills/SKILL.md) | Check SKILL.md, references and supporting files. |
| [`validate-settings`](https://github.com/pdugan20/claudelint/blob/main/skills/validate-settings/SKILL.md) | Check Claude Code settings and permission rules. |
| [`validate-hooks`](https://github.com/pdugan20/claudelint/blob/main/skills/validate-hooks/SKILL.md) | Check hook definitions and referenced scripts. |
| [`validate-mcp`](https://github.com/pdugan20/claudelint/blob/main/skills/validate-mcp/SKILL.md) | Check MCP server configuration. |
| [`validate-plugin`](https://github.com/pdugan20/claudelint/blob/main/skills/validate-plugin/SKILL.md) | Check manifests and component paths. |
| [`format-agent-files`](https://github.com/pdugan20/claudelint/blob/main/skills/format-agent-files/SKILL.md) | Apply formatting to supported project files. |
| [`optimize-instructions`](https://github.com/pdugan20/claudelint/blob/main/skills/optimize-instructions/SKILL.md) | Review and reorganize CLAUDE.md interactively. |

Formatting and optimization can change files. Start with a validation skill if you only want a report.

## Claude Code options

### Quick trial

Load the release archive for one session with the CLI installed.

```bash
claude --plugin-url https://github.com/pdugan20/claudelint/releases/latest/download/claudelint-plugin.zip
```

### Test a local checkout

If you're developing the plugin, run `claude --plugin-dir .` from the claudelint repository after [building the CLI](/development/contributing#getting-started). Verify that the expected skill appears in the session. See the [plugin development guide](https://github.com/pdugan20/claudelint/blob/main/.claude-plugin/DEVELOPMENT.md) for the checks to run before submitting a change.

### Team setup

Choose **User** for your projects, **Local** for just you in this repository or **Project** to share the choice. To recommend the plugin to collaborators, merge these keys into the project's `.claude/settings.json`.

```json
{
  "extraKnownMarketplaces": {
    "patrick-plugins": {
      "source": {
        "source": "github",
        "repo": "pdugan20/plugins"
      }
    }
  },
  "enabledPlugins": {
    "claudelint@patrick-plugins": true
  }
}
```

### Automatic validation

The plugin's dependency check looks for an installed or outdated CLI. To run a project check at session start, [configure an optional Claude Code hook](/integrations/hooks).

## Troubleshooting

### Skills don't appear

Check `/plugin` in Claude Code or `codex plugin list` in your terminal. If the plugin works in only one repository, check its [installation scope](#team-setup). Start a fresh session in the project and run the validation skill again.

### Validation fails

From the project root, check which copy of the CLI the project uses and run it directly.

```bash
npm ls claude-code-lint
npx --no claudelint check-all --no-cache
```

If npm shows no installed copy, [install the CLI](#prerequisites). If the terminal succeeds but the skill tries to run bare `claudelint`, [update the plugin](#keeping-up-to-date) and start a fresh session.

### Permission denied

Check the path in the proposed command against the installation you trust. If you decline a request, the skill may skip validation. You can run the same [project check](#validation-fails) yourself.

### Unexpected findings

Compare the working directory, CLI version and [targets](/guide/configuration#targets) with CI. To investigate one rule, run `npx claudelint check-all --explain` and look up its ID in the [rules index](/rules/overview). For missing files, check [ignore patterns](/guide/file-discovery#ignoring-files).

## Keeping up to date

### npm package updates

If the plugin reports a version mismatch, run `npm ls claude-code-lint` from the affected project. Update the dependency within its declared version range with `npm update claude-code-lint`. Check the result with `npm ls claude-code-lint` again.

### Plugin updates

The marketplace plugin and npm package update separately. If a new skill is missing, refresh the marketplace and start a fresh session after updating the plugin.

- In Claude Code, use `/plugin marketplace list`, update the installed marketplace with `/plugin marketplace update patrick-plugins` and check the plugin under **Installed** for updates.
- In a terminal, use `codex plugin marketplace upgrade` to refresh Codex’s marketplace listings. Check `codex plugin list` for the available plugin.

## Uninstalling

Use `/plugin uninstall claudelint` in Claude Code or `codex plugin remove claudelint@patrick-plugins` in your terminal for Codex. The project dependency is separate.

## See also

- [Run an optional check at Claude Code startup](/integrations/hooks)
- [Troubleshoot missing files and configuration errors](/guide/troubleshooting)
