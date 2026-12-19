# valid-complete

Use this fixture to check for false positives in Claude Code files.

Running `claudelint check-all` against this directory should produce zero errors and zero warnings.

## Config Files

- `CLAUDE.md` - Valid project instructions
- `.claude/settings.json` - Valid model, env vars, permissions
- `hooks/hooks.json` - Valid PreToolUse hook
- `.mcp.json` - Valid stdio MCP server
- `.claude/lsp.json` - Valid TypeScript language server
- `.claude/skills/example-skill/SKILL.md` - Valid skill with frontmatter
- `.claude/skills/example-skill/run.sh` - Valid script with shebang
- `.claude/agents/example-agent.md` - Valid agent with system prompt
- `.claude/output-styles/concise/concise.md` - Valid output style with guidelines
- `.claude-plugin/plugin.json` - Valid manifest with name, version, description, author
