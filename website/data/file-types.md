<!-- markdownlint-disable-file MD041 -->

| File or directory | Where claudelint looks | Command |
|---|---|---|
| [`CLAUDE.md`, `.claude/CLAUDE.md`, `CLAUDE.local.md`](/validators/claude-md) | Any directory, for Claude Code | `npx claudelint validate-claude-md` |
| [`AGENTS.md`](/validators/claude-md#agents-md) | Any directory, subject to Claude Code fallback or Codex selection | `npx claudelint validate-claude-md` |
| [`AGENTS.override.md`](/validators/claude-md#codex) | Any non-hidden directory, for Codex | `npx claudelint validate-claude-md` |
| [`.claude/rules/**/*.md`](/api/schemas/rules) | Under the root rules directory | `npx claudelint validate-claude-md` |
| [`SKILL.md` and `agents/openai.yaml`](/validators/skills) | `.agents/skills/<name>/` or `.claude/skills/<name>/` in any directory, or `skills/<name>/` at the root | `npx claudelint validate-skills` |
| [`.claude/settings.json` and `settings.local.json`](/validators/settings) | Root `.claude/` directory, including project hooks | `npx claudelint validate-settings` |
| [`.codex/hooks.json` and `.codex/config.toml` hooks](/validators/hooks#claude-code-and-codex) | Any directory, including inline `[[hooks.<Event>]]` tables | `npx claudelint validate-hooks` |
| [Plugin hooks](/validators/hooks) | `hooks/hooks.json` at the root and files named by the plugin's Codex settings | `npx claudelint validate-hooks` |
| [`.mcp.json`](/validators/mcp) and [`.codex/config.toml` servers](/validators/mcp#codex-config-toml) | Any directory, including `[mcp_servers.<id>]` tables | `npx claudelint validate-mcp` |
| [Plugin and marketplace manifests](/validators/plugin) | Root `plugin.json`, `.claude-plugin/plugin.json`, `.codex-plugin/plugin.json` and `.claude-plugin/marketplace.json` | `npx claudelint validate-plugin` |
| [Subagents](/validators/agents) | `.claude/agents/*.md` or `agents/*.md` at the root | `npx claudelint validate-agents` |
| [Output styles](/validators/output-styles) | Markdown in `.claude/output-styles/` or `output-styles/` at the root, including one level of subdirectories | `npx claudelint validate-output-styles` |
| [Language servers](/validators/lsp) | `.claude/lsp.json` or `.lsp.json` at the root | `npx claudelint validate-lsp` |
| [Slash commands](/validators/commands) | Under `.claude/commands/` or `commands/` at the root | `npx claudelint validate-commands` |
| [Claude Approvals](/validators/approvals) | `.claude/approvals.yml` or `.yaml` in any directory, plus `.claude/classifiers/<name>/def.yml` at the root | `npx claudelint validate-approvals` |
