---
description: How claudelint separates validation, configuration, and fixes.
---

# Design Philosophy

## Separation of Concerns

Validators find and parse files. Each rule checks one condition. For example, the [CLAUDE.md validator](/validators/claude-md) resolves imports so individual rules can report [missing files](/rules/claude-md/claude-md-import-missing) and [circular references](/rules/claude-md/claude-md-import-circular).

## Project-scoped by design

[Discovery](/guide/file-discovery) focuses on repository and plugin files so CI can check the same inputs as a local run. User-level files and runtime options can change what happens in a session. A lint result describes the project files claudelint examined.

## Guiding principles

- **Separate requirements from conventions.** A missing import breaks a reference. A team might also want a changelog for each skill. The [recommended preset](/guide/configuration) treats these differently.
- **Keep fixes predictable.** Automate mechanical edits and let users [preview the diff](/guide/auto-fix). Leave decisions about instruction content to the author.

## See also

- [Architecture](/development/architecture)
- [Rule system](/development/rule-system)
- [Rules by category](/rules/overview)
