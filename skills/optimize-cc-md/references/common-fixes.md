# Common Fixes

Quick reference for the most common CLAUDE.md issues and their solutions.
For the full optimization workflow, see the [main skill](../SKILL.md).

## File Too Long

`claude-md-size` reports instruction files at or over 40,000 characters, and Claude Code's docs recommend under 200 lines per CLAUDE.md. To reduce what loads in every session:

- Move area-specific sections into rules files with `paths` frontmatter
- Move multi-step procedures into skills
- Remove generic advice and content Claude can work out from the code

Splitting the file with `@path` imports, or into rules files without `paths`, doesn't reduce what loads. See [size optimization](./size-optimization.md) for detailed strategies.

## Import Issues

**Missing imports**: an `@path` import points to a file that doesn't exist:

```text
Error: Imported file not found: docs/setup.md
Fix: Correct the path, create the file, or remove the import
```

**Circular imports**: A imports B, and B imports A:

```text
Fix: Import the shared file from one place only
```

**Depth exceeded**: an import chain goes more than four hops from CLAUDE.md, and Claude Code doesn't load the files past that:

```text
Fix: Import the deep file directly from CLAUDE.md, or move its content into a rules file
```

**`@import path` lines**: `@import` refers to a file named `import`, so the path after it isn't loaded. Write `@path` instead, or move the content into a rules file.

See [rules and imports](./rules-and-imports.md) for details.

## Organization Problems

**Too many sections**: CLAUDE.md has dozens of top-level headings:

- Group related sections together
- Move area-specific topics into path-scoped rules files

**Generic content**: Remove obvious advice:

- "Always write clean code" (too generic)
- "Follow best practices" (adds no value)
- "Use proper error handling" (obvious)

**Rules a tool enforces**: Don't repeat `.claude/settings.json` permissions or lint settings in CLAUDE.md. The tools enforce them either way.

**Rules files that load everywhere**: A rules file with `glob:` or `globs:` frontmatter has no `paths`, so it loads in every session. Rename the key to `paths`.
