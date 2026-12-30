---
description: Install the claudelint plugin in Claude Code, verify the CLI and run a skill in your project.
---

# Claude Code Plugin

Run `/claudelint:validate-all` in Claude Code to check your project without leaving the conversation. The plugin uses the [same CLI](/guide/getting-started) as your terminal.

## Installation

### Prerequisites

Run these commands from the project root. Skip the first one if you already installed the CLI.

```bash
npm install --save-dev claude-code-lint
npm ls claude-code-lint
```

The plugin looks for the project’s CLI first, then a global npm installation. Before approving a command, check that its path points to the installation you trust.

### In Claude Code

In a Claude Code session, add the marketplace once, then install the plugin.

```text
/plugin marketplace add pdugan20/skills
/plugin install claudelint@patrick-plugins
```

Open `/plugin` to check that claudelint is enabled. Run `/claudelint:validate-all`.

## Skills

Ask Claude in your own words or use a command such as `/claudelint:validate-instructions`.

### Validation

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">

<SkillCard
  name="claudelint:validate-all"
  description="Runs every validator on your entire project — CLAUDE.md, skills, settings, hooks, MCP servers, and plugin manifests."
  example="Run all validators on my project"
  link="https://github.com/pdugan20/claudelint/blob/main/skills/validate-all/SKILL.md"
/>

<SkillCard
  name="claudelint:validate-instructions"
  description="Checks CLAUDE.md file size, @import directives, frontmatter, and section organization."
  example="Is my CLAUDE.md ok?"
  link="https://github.com/pdugan20/claudelint/blob/main/skills/validate-instructions/SKILL.md"
/>

<SkillCard
  name="claudelint:validate-skills"
  description="Checks SKILL.md frontmatter, allowed-tools, file references, and shell script security."
  example="Why is my skill not loading?"
  link="https://github.com/pdugan20/claudelint/blob/main/skills/validate-skills/SKILL.md"
/>

<SkillCard
  name="claudelint:validate-settings"
  description="Checks settings.json schema, permissions, and environment variables."
  example="Check my settings"
  link="https://github.com/pdugan20/claudelint/blob/main/skills/validate-settings/SKILL.md"
/>

<SkillCard
  name="claudelint:validate-hooks"
  description="Checks hooks.json events, matcher patterns, and command script references."
  example="Why is my hook not firing?"
  link="https://github.com/pdugan20/claudelint/blob/main/skills/validate-hooks/SKILL.md"
/>

<SkillCard
  name="claudelint:validate-mcp"
  description="Checks .mcp.json transport types, server names, and environment variables."
  example="Validate my MCP config"
  link="https://github.com/pdugan20/claudelint/blob/main/skills/validate-mcp/SKILL.md"
/>

<SkillCard
  name="claudelint:validate-plugin"
  description="Checks plugin.json manifest schema, versioning, and component references."
  example="Check my plugin manifest"
  link="https://github.com/pdugan20/claudelint/blob/main/skills/validate-plugin/SKILL.md"
/>

</div>

### Quality and Optimization

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">

<SkillCard
  name="claudelint:format-agent-files"
  description="Formats supported project files."
  example="Fix my markdown formatting"
  link="https://github.com/pdugan20/claudelint/blob/main/skills/format-agent-files/SKILL.md"
/>

<SkillCard
  name="claudelint:optimize-instructions"
  description="Interactive workflow to reduce CLAUDE.md size, remove generic content, and organize @import files."
  example="My CLAUDE.md is too long, help me organize it"
  link="https://github.com/pdugan20/claudelint/blob/main/skills/optimize-instructions/SKILL.md"
/>

</div>

<llm-only>

| Skill | What it does |
|---|---|
| [`validate-all`](https://github.com/pdugan20/claudelint/blob/main/skills/validate-all/SKILL.md) | Check the whole project. |
| [`validate-instructions`](https://github.com/pdugan20/claudelint/blob/main/skills/validate-instructions/SKILL.md) | Check project instructions. |
| [`validate-skills`](https://github.com/pdugan20/claudelint/blob/main/skills/validate-skills/SKILL.md) | Check SKILL.md, references and supporting files. |
| [`validate-settings`](https://github.com/pdugan20/claudelint/blob/main/skills/validate-settings/SKILL.md) | Check Claude Code settings and permission rules. |
| [`validate-hooks`](https://github.com/pdugan20/claudelint/blob/main/skills/validate-hooks/SKILL.md) | Check hook definitions and referenced scripts. |
| [`validate-mcp`](https://github.com/pdugan20/claudelint/blob/main/skills/validate-mcp/SKILL.md) | Check MCP server configuration. |
| [`validate-plugin`](https://github.com/pdugan20/claudelint/blob/main/skills/validate-plugin/SKILL.md) | Check manifests and component paths. |
| [`format-agent-files`](https://github.com/pdugan20/claudelint/blob/main/skills/format-agent-files/SKILL.md) | Apply formatting to supported project files. |
| [`optimize-instructions`](https://github.com/pdugan20/claudelint/blob/main/skills/optimize-instructions/SKILL.md) | Review and reorganize CLAUDE.md interactively. |

</llm-only>

Formatting and optimization can change files. Start with a validation skill for a report.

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
        "repo": "pdugan20/skills"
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

Check `/plugin` in Claude Code. If the plugin works in only one repository, check its [installation scope](#team-setup). Start a fresh session in the project and run the validation skill again.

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

Compare the working directory, CLI version, and configuration with CI. To investigate one rule, run `npx --no claudelint check-all --explain` and look up its ID in the [rules index](/rules/overview). For missing files, check [ignore patterns](/guide/file-discovery#ignoring-files).

## Keeping up to date

### npm package updates

If the plugin reports a version mismatch, run `npm ls claude-code-lint` from the affected project. Update the dependency within its declared version range with `npm update claude-code-lint`. Check the result with `npm ls claude-code-lint` again.

### Plugin updates

The marketplace plugin and npm package update separately. If a new skill is missing, refresh the marketplace and start a fresh session after updating the plugin.

Run `/plugin marketplace update patrick-plugins`. Check **Installed** in `/plugin` for updates.

If you installed the plugin before December 30, 2026, your marketplace points at `pdugan20/plugins`, which no longer gets updates. Remove it, then [install the plugin](#installation) again.

```text
/plugin marketplace remove patrick-plugins
```

## Uninstalling

Use `/plugin uninstall claudelint` in Claude Code. The project dependency is separate.

## See also

- [Run an optional check at Claude Code startup](/integrations/hooks)
- [Troubleshoot missing files and configuration errors](/guide/troubleshooting)
