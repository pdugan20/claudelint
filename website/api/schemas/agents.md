---
description: 'Schema reference for agent file YAML frontmatter fields, types, and constraints.'
---

# Agent Frontmatter

<SchemaRef
  validator="Agents" validator-link="/validators/agents"
  docs="Subagent frontmatter fields" docs-link="https://code.claude.com/docs/en/sub-agents#supported-frontmatter-fields"
/>

<llm-only>

[Validator](/validators/agents) · [Subagent frontmatter fields](https://code.claude.com/docs/en/sub-agents#supported-frontmatter-fields)

</llm-only>

Agent files are flat `.md` files (e.g., `.claude/agents/code-reviewer.md`). The YAML frontmatter configures the agent; the file body is the system prompt.

## Fields

| Field             | Type               | Required | Description                                                                                                                                                        |
| ----------------- | ------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `name`            | string             | yes      | Lowercase with hyphens, max 64 chars                                                                                                                               |
| `description`     | string             | yes      | Min 10 chars, third-person voice                                                                                                                                   |
| `model`           | string             | no       | Alias (`sonnet`, `opus`, `haiku`, `inherit`) or full model ID (e.g. `claude-opus-4-6`)                                                                             |
| `tools`           | string \| string[] | no       | [Tool names](/api/schemas#tool-names) to allow. A space- or comma-separated string (`Read, Glob, Grep`) or a YAML list                                             |
| `disallowedTools` | string \| string[] | no       | [Tool names](/api/schemas#tool-names) to disallow. Same forms as `tools`                                                                                           |
| `permissionMode`  | string             | no       | [Permission mode](/api/schemas#permission-modes): `default`, `manual`, `acceptEdits`, `auto`, `dontAsk`, `bypassPermissions`, or `plan`                            |
| `skills`          | string[]           | no       | Skills this agent can use                                                                                                                                          |
| `hooks`           | object             | no       | [Hooks configuration](/api/schemas/hooks)                                                                                                                          |
| `memory`          | string             | no       | `user`, `project`, or `local`                                                                                                                                      |
| `effort`          | string             | no       | [Effort level](/api/schemas#effort-levels): `low`, `medium`, `high`, `xhigh`, or `max`                                                                             |
| `maxTurns`        | number             | no       | Maximum agent turns (positive integer)                                                                                                                             |
| `autoCompactWindow` | number | no | Auto-compact window for this subagent, a whole number of tokens of at least 100000 |
| `mcpServers`      | (string\|object)[] | no       | MCP server references or inline definitions                                                                                                                        |
| `color`           | string             | no       | [Display color](/api/schemas#agent-colors): `red`, `blue`, `green`, `yellow`, `purple`, `orange`, `pink`, or `cyan`                                                |
| `omitClaudeMd` | boolean | no | Omit user, project, and local instructions for a subagent; managed policy still applies |
| `background`      | boolean            | no       | Keep the subagent in the background even when a foreground run is requested                                                                                                                          |
| `isolation`       | string             | no       | `worktree` — run in a temporary git worktree                                                                                                                       |
| `initialPrompt`   | string             | no       | Auto-submitted as the first user turn when this agent runs as the main session agent (via `--agent` or the `agent` setting). Prepended to any user-provided prompt |
| `experimental` | object | no | Experimental options: `cacheTtl` accepts `5m` or `1h` |

**Combining `tools` and `disallowedTools`:**

Both may be set. `disallowedTools` is applied first, then `tools` is resolved against the
remaining pool; a tool listed in both is removed.

## Example

```yaml
---
name: code-reviewer
description: Reviews code changes for quality, security, and best practices.
model: sonnet
tools:
  - Read
  - Glob
  - Grep
color: blue
---
```
