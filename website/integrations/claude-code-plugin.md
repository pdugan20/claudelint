---
description: Install the claudelint plugin in Claude Code or Codex, verify the CLI and run a skill in your project.
---

# Plugin for Claude Code and Codex

The optional plugin gives your agent skills for running the claudelint CLI. You can also [run the CLI directly](/guide/getting-started).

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

- **No skills appear.** Check `/plugin` or `codex plugin list`. Start a fresh session in the project after installing the plugin.
- **Command not found.** [Check the CLI version](#prerequisites) from the project root. If that works but the skill tries to run bare `claudelint`, [update the plugin](#keeping-up-to-date) and start a fresh session.
- **Results differ from CI.** Compare the working directory, CLI version, [configuration](/guide/configuration) and targets. See [Troubleshooting](/guide/troubleshooting).

## Keeping up to date

Update the project dependency with `npm update claude-code-lint`. Marketplace versions can differ from the npm release.

- In Claude Code, use `/plugin marketplace list`, update the installed marketplace with `/plugin marketplace update patrick-plugins` and check the plugin under **Installed** for updates.
- In a terminal, use `codex plugin marketplace upgrade` to refresh Codex’s marketplace listings. Check `codex plugin list` for the available plugin.

## Uninstalling

Use `/plugin uninstall claudelint` in Claude Code or `codex plugin remove claudelint@patrick-plugins` in your terminal for Codex. The project dependency is separate.
