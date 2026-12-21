---
description: Choose how to use claudelint with your agent, local workflow or CI.
---

# Integrations

[Run your first check](/guide/getting-started) from the terminal, then use the same CLI inside Claude Code, a Git hook or CI.

## Work with an agent

- [Use the plugin in Claude Code or Codex](/integrations/claude-code-plugin) to run checks from a session.
- [Run a check when Claude Code starts](/integrations/hooks) with an optional project hook.
- [Check hook definitions](/validators/hooks) in Claude Code plugins or Codex projects.

## Resolve findings

- [Choose agents and configure rules](/guide/configuration)
- [Ignore files](/guide/file-discovery#ignoring-files)
- [Preview and apply fixes](/guide/auto-fix)
- [Suppress a finding](/guide/inline-disables)
- [Troubleshoot missing files and unexpected results](/guide/troubleshooting)

## Share checks with a team

Start with the [GitHub Actions workflow](/integrations/ci#basic-setup) to annotate pull requests. [Use a pre-commit hook](/integrations/ci#git-hooks) to catch errors before you push.

- [Add npm scripts](/integrations/npm-scripts)
- [Check a monorepo](/integrations/monorepos)
- [Run in CI](/integrations/ci)
- [Publish SARIF results](/integrations/sarif)
- [Write a custom rule](/development/custom-rules)
- [Use the Node.js API](/api/overview)
