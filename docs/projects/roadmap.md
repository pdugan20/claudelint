# Roadmap

**Last updated:** 2026-12-18

Planned work is tracked in Linear, in the project
[claudelint for Codex and open agent formats](https://linear.app/pats-dev-projects/project/claudelint-for-codex-and-open-agent-formats-16c28fb00283).
This file no longer lists tasks, so it can't drift from the tracker.

## Shipped since the last update

The February 2026 roadmap aimed at a stable 0.2.0 release. Releases since then reached 0.14.0, and the
work moved to Codex and the shared agent formats:

- `targets` for Claude Code and Codex projects, Codex `AGENTS.md` and `AGENTS.override.md` discovery
  and its 32 KiB instruction budget
- Agent Skills checks, Claude Code's skill additions and Codex's `agents/openai.yaml`
- Portable Agent Plugins manifests, `.codex-plugin/plugin.json`, and manifest agreement
- Codex hooks files and the MCP servers in `.codex/config.toml`
- Upstream docs watch for Claude Code, Codex, Agent Skills and Agent Plugins

See [CHANGELOG.md](../../CHANGELOG.md) for each release.

## Ideas not scheduled

Kept from the February roadmap for reference. None is planned. Open a Linear issue before starting one.

- Red flags detection: stale commands, dead file references, old TODOs
- Progressive disclosure checks for long instruction files
- `skill-placeholder-content`: TODO, FIXME and HACK left in `SKILL.md`
- MCP registry validation, once a public registry API exists
- External tool integration (shellcheck, markdownlint)
