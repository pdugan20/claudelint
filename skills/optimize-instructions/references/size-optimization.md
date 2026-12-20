# Size Optimization Strategies

How to reduce what loads from CLAUDE.md in every session.

## The Limits That Matter

- **200 lines per CLAUDE.md**: Claude Code's docs recommend staying under this. Longer files cost more context and reduce how closely Claude follows them, and Claude Code warns at startup and in `/status` about instruction files over the recommended length.
- **40,000 characters per file that loads on demand**: with a 200K context window, Claude Code reads only the start of a longer subdirectory CLAUDE.md or path-scoped rules file. claudelint's `claude-md-size` rule reports every instruction file at or over this limit by default.
- **4 MiB**: Claude Code skips a CLAUDE.md larger than this.

Check a file with:

```bash
wc -l -m CLAUDE.md
```

`wc -m` counts characters, which is what these limits measure.

## What Causes CLAUDE.md Bloat?

### 1. Generic advice

Common culprits that add length without value:

- "Always write clean code"
- "Follow best practices"
- "Use proper error handling"
- "Write tests for your code"

Claude already follows these principles. Generic advice doesn't tell Claude anything about your project.

### 2. Content Claude can work out

- Directory listings and project trees
- Dependency lists copied from `package.json`
- Architecture overviews that restate the code

Claude reads the codebase. Keep what it can't infer: pitfalls, the reasons behind decisions, and conventions that differ from tool defaults.

### 3. Rules a tool already enforces

Permission rules in `.claude/settings.json`, and lint or format settings, are enforced by tools. Repeating them in CLAUDE.md costs context without making them stronger:

```markdown
<!-- CLAUDE.md -->
Never run rm -rf.

<!-- .claude/settings.json already has: -->
{
  "permissions": {
    "deny": ["Bash(rm -rf *)"]
  }
}
```

Remove the CLAUDE.md line. The setting is enforced whatever the instructions say.

### 4. Area-specific instructions

Sections that only matter for one language, package or folder load in every session when they live in CLAUDE.md. Move them into a path-scoped rules file. See [rules and imports](./rules-and-imports.md).

### 5. Procedures

Release checklists, migration runbooks and other multi-step procedures are only needed when someone runs them. Move them into a skill, which loads only when invoked.

### 6. Repeated instructions

The same rule in several sections costs context each time and can drift into contradictions. Keep each instruction in one place.

## What Doesn't Help

- **Splitting with `@path` imports.** Imported files load with the file that imports them, so the total stays the same.
- **Moving content into rules files without `paths`.** Those load at launch, like CLAUDE.md.

Both can make a file easier to edit, but neither reduces what loads.

## Before and After

### Before: 610 lines, all loaded every session

```markdown
# CLAUDE.md

## Project Overview
## Build and Test
## Git Workflow
## Frontend Conventions      (180 lines, only for src/components/)
## Database Migrations       (120 lines, only for db/)
## Release Checklist         (90 lines, used once a week)
## Always Remember           (60 lines of generic advice)
```

### After: 160 lines in CLAUDE.md

```text
CLAUDE.md                        Project overview, build and test, git workflow
.claude/rules/frontend.md        paths: "src/components/**"
.claude/rules/database.md        paths: "db/**"
.claude/skills/release/SKILL.md  Release checklist
```

The generic advice is removed. The frontend and database sections load only for their folders, and the release checklist loads only when someone asks for a release.

## Verify After Changes

```bash
node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js" validate-claude-md --verbose
wc -l -m CLAUDE.md .claude/rules/*.md
```

claudelint also checks the new rules files' frontmatter and glob patterns.

## When to Stop Optimizing

Stop when CLAUDE.md is under about 200 lines, every remaining instruction applies to most sessions, and `claude-md-size` reports nothing. Moving short, always-relevant sections into rules files adds files to maintain without loading any less.
