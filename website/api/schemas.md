---
description: Look up Claude Code file fields and find the checks for Codex configuration, Agent Skills and portable plugins.
---

# File schemas

A schema describes the fields a file accepts. The [rules index](/rules/overview) shows which checks are enabled by a preset, including optional conventions. For claudelint’s own settings, see [configuration](/guide/configuration).

## Codex and shared formats

| File | Checks |
|---|---|
| `AGENTS.md` and `AGENTS.override.md` | [Instruction selection and size](/validators/claude-md#codex) |
| `SKILL.md` and `agents/openai.yaml` | [Shared fields and Codex metadata](/validators/skills) |
| `.codex/config.toml` | [MCP server tables](/validators/mcp#codex-config-toml) and [inline hooks](/validators/hooks#claude-code-and-codex) |
| `.codex/hooks.json` | [Codex events and handlers](/validators/hooks) |
| `plugin.json` and `.codex-plugin/plugin.json` | [Portable and Codex manifests](/validators/plugin#portable-and-codex-manifests) |

The TOML checks cover those sections only. For supported locations, see [file discovery](/guide/file-discovery).

## Claude Code fields {#quick-reference}

| Schema | Config File | Official Docs |
|--------|-------------|---------------|
| [Skills](/api/schemas/skills) | `SKILL.md` frontmatter | [Skills reference](https://code.claude.com/docs/en/skills#frontmatter-reference) |
| [Agents](/api/schemas/agents) | `.claude/agents/*.md` frontmatter | [Subagent fields](https://code.claude.com/docs/en/sub-agents#supported-frontmatter-fields) |
| [Hooks](/api/schemas/hooks) | `hooks.json` | [Hooks](https://code.claude.com/docs/en/hooks) |
| [MCP](/api/schemas/mcp) | `.mcp.json` | [MCP servers](https://code.claude.com/docs/en/mcp) |
| [Plugin Manifest](/api/schemas/plugin) | `.claude-plugin/plugin.json` | [Plugin schema](https://code.claude.com/docs/en/plugins/manifest-reference#manifest-file) |
| [Marketplace](/api/schemas/marketplace) | `marketplace.json` | [Marketplace schema](https://code.claude.com/docs/en/plugins/marketplace-reference#marketplace-file) |
| [Settings](/api/schemas/settings) | `settings.json` | [Settings](https://code.claude.com/docs/en/settings-reference) |
| [LSP](/api/schemas/lsp) | `.lsp.json` | [LSP servers](https://code.claude.com/docs/en/plugins/manifest-reference#lspservers) |
| [Output Styles](/api/schemas/output-styles) | `.claude/output-styles/*.md` frontmatter | [Output styles](https://code.claude.com/docs/en/output-styles#frontmatter) |
| [Rules](/api/schemas/rules) | `.claude/rules/*.md` frontmatter | [Path-specific rules](https://code.claude.com/docs/en/memory#path-specific-rules) |

For policy and classifier YAML, see [Claude Approvals](/validators/approvals).

## Valid Values Reference

These lists describe the Claude Code values used by several checks. Consult the relevant field and rule for exceptions.

### Tool Names

claudelint recognizes these names in tool lists and permission rules. The [Claude Code tools reference](https://code.claude.com/docs/en/tools-reference) describes which tools are available in each session.

| Tool | Purpose |
|------|---------|
| `Agent` | Delegate work to a subagent |
| `Artifact` | Create an HTML artifact |
| `AskUserQuestion` | Ask the user a question |
| `Bash` | Run a shell command |
| `CodeHost` | Update a review thread or retry a check during a supported watch |
| `CronCreate` | Schedule a prompt |
| `CronDelete` | Cancel a scheduled prompt |
| `CronList` | List scheduled prompts |
| `Edit` | Edit part of a file |
| `EndConversation` | End a conversation |
| `EnterPlanMode` | Start planning an implementation |
| `EnterWorktree` | Move into a Git worktree |
| `ExitPlanMode` | Present a plan for approval |
| `ExitWorktree` | Return from a Git worktree |
| `Glob` | Find files by name or path |
| `Grep` | Search file contents |
| `ListAgents` | List agents and sessions available for messaging |
| `ListMcpResourcesTool` | List resources from MCP servers |
| `ListPlugins` | List plugins |
| `ListSkills` | List skills |
| `LSP` | Query a language server |
| `McpEvents` | List or subscribe to MCP events |
| `Monitor` | Run a command and follow its output |
| `NotebookEdit` | Edit a Jupyter notebook |
| `PowerShell` | Run a PowerShell command |
| `propose_skills` | Suggest skills in a supported session |
| `PushNotification` | Send a notification |
| `Read` | Read a file |
| `ReadMcpResourceTool` | Read an MCP resource |
| `RemoteTrigger` | Manage remote triggers |
| `REPL` | Run JavaScript in Code Mode |
| `ReportFindings` | Report code review findings |
| `ScheduleWakeup` | Schedule the next session wake-up |
| `SearchPlugins` | Search for plugins |
| `SearchSkills` | Search for skills |
| `SendMessage` | Message another agent or session |
| `SendUserFile` | Deliver a file to the Claude app |
| `ShareOnboardingGuide` | Share a setup guide |
| `Skill` | Run a skill |
| `SubagentHandback` | Return control from a subagent |
| `SuggestPluginInstall` | Recommend a plugin |
| `SuggestSkills` | Recommend skills |
| `TaskCreate` | Create a task |
| `TaskGet` | Read a task |
| `TaskList` | List tasks |
| `TaskStop` | Stop a task |
| `TaskUpdate` | Update a task |
| `TodoWrite` | Manage a to-do list |
| `ToolSearch` | Find and load a tool |
| `WaitForMcpServers` | Wait for servers to connect |
| `WebFetch` | Fetch a web page |
| `WebSearch` | Search the web |
| `Workflow` | Run a workflow |
| `Write` | Create or replace a file |

Claude Code 2.1.353 also reports `McpTaskCheck` and `SavePlugin` in its startup tool list. claudelint accepts these exact names in `permissions.allow`, `permissions.ask` and `permissions.deny`.

claudelint also recognizes four older names in existing configurations. Use `Agent` for `Task`, `Skill` for `SlashCommand`, and `Read` for `TaskOutput`. Claude Code removed `SendFeedback` along with feedback drafts.

### Model Names

Common aliases for `model` fields in skill and agent frontmatter.

| Value | Description |
|-------|-------------|
| `sonnet` | Claude Sonnet |
| `opus` | Claude Opus |
| `haiku` | Claude Haiku |
| `fable` | Claude Fable |
| `inherit` | Inherit from parent context |

::: info
Skill and agent `model` fields also accept full model IDs (e.g., `claude-opus-4-6`). The `model` field in `settings.json` accepts arbitrary strings (full model IDs, ARNs, aliases) and is not restricted to this enum.
:::

### Hook Events

Valid event keys for hooks configuration. All names are PascalCase.

| Event | Description |
|-------|-------------|
| `DirectoryAdded` | A directory is added to the session |
| `PreModelSwitch` | Before switching models |
| `PostModelSwitch` | After switching models |
| `PreSkillShellCommand` | Before a skill's injected shell command runs; can block it |
| `PreToolUse` | Before a tool call executes; can block it |
| `PostToolUse` | After a tool call succeeds |
| `PostToolUseFailure` | After a tool call fails |
| `PostToolBatch` | After a full batch of parallel tool calls resolves, before the next model call |
| `PermissionRequest` | When a permission dialog appears |
| `PermissionDenied` | When a tool call is denied by the auto mode classifier; can return `{retry: true}` |
| `UserPromptSubmit` | When the user submits a prompt, before Claude processes it |
| `UserPromptExpansion` | When a user-typed command expands into a prompt, before it reaches Claude |
| `Notification` | When Claude Code sends a notification |
| `MessageDisplay` | While assistant message text is displayed |
| `Stop` | When Claude finishes responding |
| `StopFailure` | When the turn ends due to an API error |
| `Interrupt` | When an interruption ends the main turn. Match the source with `user`, `session`, or `system` |
| `Setup` | When Claude Code starts with `--init-only`, `--init`, or `--maintenance` (one-time CI/script preparation) |
| `SubagentStart` | When a subagent is spawned |
| `SubagentStop` | When a subagent finishes |
| `PreCompact` | Before context compaction |
| `PostCompact` | After context compaction completes |
| `ConfigChange` | When a configuration file changes during a session |
| `SessionStart` | When a session begins or resumes |
| `SessionEnd` | When a session terminates |
| `WorktreeCreate` | When a git worktree is created |
| `WorktreeRemove` | When a git worktree is removed |
| `TeammateIdle` | When an agent team teammate is about to go idle |
| `TaskCreated` | When a task is being created via `TaskCreate` |
| `TaskCompleted` | When a task is being marked as completed |
| `InstructionsLoaded` | When a CLAUDE.md or `.claude/rules/*.md` file is loaded into context |
| `Elicitation` | When an MCP server requests user input during a tool call |
| `ElicitationResult` | After user responds to MCP elicitation, before sending back to the server |
| `CwdChanged` | When the working directory changes (e.g. `cd` command) |
| `FileChanged` | When a watched file changes on disk; `matcher` specifies which filenames to watch |

### Hook Types

Valid values for the `type` field in hook handlers.

| Type | Description |
|------|-------------|
| `command` | Executes a shell command |
| `http` | Sends a POST request to a URL |
| `mcp_tool` | Calls a tool on an already-connected MCP server |
| `prompt` | Sends a prompt to Claude |
| `agent` | Delegates to a named agent |

### Permission Modes

Valid values for the `permissionMode` field in agent frontmatter.

| Mode | Description |
|------|-------------|
| `default` | Standard permission prompts |
| `manual` | Alias for `default` (Claude Code v2.1.200+) |
| `acceptEdits` | Auto-accept file edits |
| `auto` | Auto mode classifier decides per tool call |
| `dontAsk` | Treat permission prompts as denied |
| `bypassPermissions` | Skip permission checks (use with care) |
| `plan` | Plan mode |

### Effort Levels

Valid values for the `effort` field in skill and agent frontmatter. Available levels depend on the model.

| Level | Description |
|-------|-------------|
| `low` | Minimum reasoning effort |
| `medium` | Standard effort |
| `high` | Increased reasoning effort |
| `xhigh` | Extended reasoning effort |
| `max` | Maximum reasoning effort |

### Agent Colors

Valid values for the `color` field in agent frontmatter (display color in task list and transcript).

| Color |
|-------|
| `red`, `blue`, `green`, `yellow`, `purple`, `orange`, `pink`, `cyan` |

::: info
claudelint also accepts `magenta` for backward compatibility with older agent files.
:::

### Context Modes

Valid values for the `context` field in skill frontmatter.

| Mode | Description |
|------|-------------|
| `fork` | Run in a forked subagent (requires `agent` field) |

### MCP Transport Types

Valid values for the `type` field in MCP server configuration.

| Type | Description |
|------|-------------|
| `stdio` | Local subprocess (default when `command` is present) |
| `sse` | Server-Sent Events (deprecated) |
| `http` | HTTP endpoint |
| `streamable-http` | Alias for `http` |
| `ws` | WebSocket connection |

## JSON Schema Files

claudelint maintains JSON Schema files for IDE integration and external tooling. These are available in the [`schemas/`](https://github.com/pdugan20/claudelint/tree/main/schemas) directory:

| Schema | File | Description |
|--------|------|-------------|
| Skill frontmatter | [`skill-frontmatter.schema.json`](https://github.com/pdugan20/claudelint/blob/main/schemas/skill-frontmatter.schema.json) | SKILL.md YAML frontmatter |
| Agent frontmatter | [`agent-frontmatter.schema.json`](https://github.com/pdugan20/claudelint/blob/main/schemas/agent-frontmatter.schema.json) | Agent file YAML frontmatter |
| Settings | [`settings.schema.json`](https://github.com/pdugan20/claudelint/blob/main/schemas/settings.schema.json) | Claude Code settings |
| Hooks config | [`hooks-config.schema.json`](https://github.com/pdugan20/claudelint/blob/main/schemas/hooks-config.schema.json) | hooks.json structure |
| MCP config | [`mcp-config.schema.json`](https://github.com/pdugan20/claudelint/blob/main/schemas/mcp-config.schema.json) | .mcp.json structure |
| Plugin manifest | [`plugin-manifest.schema.json`](https://github.com/pdugan20/claudelint/blob/main/schemas/plugin-manifest.schema.json) | plugin.json structure |
| LSP config | [`lsp-config.schema.json`](https://github.com/pdugan20/claudelint/blob/main/schemas/lsp-config.schema.json) | .lsp.json structure |
| Output style | [`output-style-frontmatter.schema.json`](https://github.com/pdugan20/claudelint/blob/main/schemas/output-style-frontmatter.schema.json) | Output style YAML frontmatter |
| Rules frontmatter | [`rules-frontmatter.schema.json`](https://github.com/pdugan20/claudelint/blob/main/schemas/rules-frontmatter.schema.json) | Rules file frontmatter |
| Marketplace | [`marketplace.schema.json`](https://github.com/pdugan20/claudelint/blob/main/schemas/marketplace.schema.json) | marketplace.json structure |

Running `npm run generate:json-schemas` produces auto-generated versions (from Zod schemas) in `schemas/generated/`. Run `npm run check:schema-sync` to verify generated and published schemas stay in sync.

## See Also

- [Validators Overview](/validators/overview) - What each validator checks
- [Types](/api/types) - TypeScript type definitions for the claudelint API
- [Configuration](/guide/configuration) - claudelint configuration options
- [Claude Code overview](https://code.claude.com/docs/en/overview)
