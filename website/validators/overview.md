---
pageClass: file-reference
description: Choose a claudelint validator by what you want to check. Run one command for instructions, skills, hooks, settings or another file type.
---

# Validators

Run `npx claudelint check-all` to check the whole project. To focus on one file type, run its validator from your project root. This command checks skills for broken links and other errors.

```bash
npx claudelint validate-skills
```

## Choose a validator

Use `npx claudelint` followed by the command below. Select a validator to see its rules and examples.

| Validator | What it checks | Command |
|---|---|---|
| [Instructions](/validators/claude-md) | Missing imports, circular references and file size limits | `validate-claude-md` |
| [Skills](/validators/skills) | Frontmatter, referenced files and supporting scripts | `validate-skills` |
| [Settings](/validators/settings) | Claude Code permissions and project hooks | `validate-settings` |
| [Hooks](/validators/hooks) | Event names, matchers and missing scripts in plugin and Codex hooks | `validate-hooks` |
| [MCP servers](/validators/mcp) | Server commands, URLs and transports | `validate-mcp` |
| [Plugins](/validators/plugin) | Manifest versions and component paths | `validate-plugin` |
| [Subagents](/validators/agents) | Claude Code agent definitions, models and tool references | `validate-agents` |
| [Language servers](/validators/lsp) | Language IDs, file extensions and server commands | `validate-lsp` |
| [Output styles](/validators/output-styles) | Frontmatter and style guidelines | `validate-output-styles` |
| [Slash commands](/validators/commands) | Legacy command directories | `validate-commands` |
| [Approvals](/validators/approvals) | Policy and classifier fields | `validate-approvals` |

## Checking AGENTS.md

Use `npx claudelint validate-claude-md` for both `CLAUDE.md` and [`AGENTS.md`](/validators/claude-md#agents-md). [Enable the Codex target](/guide/configuration#targets) to check Codex's combined instruction limit. The subagent validator checks Claude Code agent definitions.

## Find a file or rule

- [File discovery](/guide/file-discovery) lists the paths claudelint searches and how ignores work.
- [File schemas](/api/schemas) describe the fields inside each file.
- [Rules](/rules/overview) explains the rule IDs in your report.
