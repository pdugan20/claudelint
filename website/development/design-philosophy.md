---
description: How claudelint separates shared formats, agent behavior and optional project conventions.
---

# Design philosophy

A useful check tells a developer which agent will read a file, what can go wrong and what change would help.

## Separation of concerns

Start with the shared format, then check each reader’s behavior. A portable [skill](/validators/skills) has a name and description. Claude Code recognizes extra frontmatter fields. Codex reads optional metadata from `agents/openai.yaml`.

The distinction also matters for instructions. A valid `AGENTS.md` can exceed [Codex’s combined size budget](/rules/claude-md/claude-md-codex-size) because of a file higher in the tree.

## Project-scoped by design

[Discovery](/guide/file-discovery) focuses on repository and plugin files so CI can check the same inputs as a local run. User-level files and runtime options can change what happens in a session. A lint result describes the project files claudelint examined.

## Guiding principles

- **Separate requirements from conventions.** A missing import breaks a reference. A team might also want a changelog for each skill. The [recommended preset](/guide/configuration) treats these differently.
- **Explain the reader.** Identify when a check depends on `targets` and when the path already identifies the host.
- **Keep fixes predictable.** Automate mechanical edits and let users [preview the diff](/guide/auto-fix). Leave decisions about instruction content to the author.

## See also

- [Architecture](/development/architecture)
- [Rule system](/development/rule-system)
- [Rules by category](/rules/overview)
