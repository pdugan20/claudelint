<!-- markdownlint-disable-file MD041 -->

| File or directory | Where claudelint looks |
|---|---|
| [`CLAUDE.md`, `.claude/CLAUDE.md`, `CLAUDE.local.md`](/validators/claude-md) | Any directory |
| [`AGENTS.md`](/validators/claude-md#agents-md) | Where the [instruction file settings](/guide/configuration#instruction-files) apply |
| [`.claude/rules/**/*.md`](/api/schemas/rules) | Under the root rules directory |
| [`SKILL.md`](/validators/skills) | `.agents/skills/<name>/` or `.claude/skills/<name>/` in any directory, or `skills/<name>/` at the root |
| [`.claude/settings.json` and `settings.local.json`](/validators/settings) | Root `.claude/` directory, including project hooks |
| [Plugin hooks](/validators/hooks) | `hooks/hooks.json` at the root and files referenced by the manifest |
| [`.mcp.json`](/validators/mcp) | Any directory |
| [Plugin and marketplace manifests](/validators/plugin) | Root `plugin.json`, `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` |
| [Subagents](/validators/agents) | `.claude/agents/*.md` or `agents/*.md` at the root |
| [Output styles](/validators/output-styles) | Markdown in `.claude/output-styles/` or `output-styles/` at the root, including one level of subdirectories |
| [Language servers](/validators/lsp) | `.claude/lsp.json` or `.lsp.json` at the root |
| [Slash commands](/validators/commands) | Under `.claude/commands/` or `commands/` at the root |
| [Claude Approvals](/validators/approvals) | `.claude/approvals.yml` or `.yaml` in any directory, plus `.claude/classifiers/<name>/def.yml` at the root |
