# Rules and Imports

Where each kind of instruction belongs, and how Claude Code loads it. Based on Claude Code's [memory docs](https://code.claude.com/docs/en/memory).

## Where Instructions Belong

| Content | Put it in | When it loads |
|---|---|---|
| Build and test commands, project layout, conventions that apply everywhere | `CLAUDE.md` | Every session |
| Topics that apply everywhere but make CLAUDE.md hard to read | `.claude/rules/<topic>.md` without `paths` | Every session, same as CLAUDE.md |
| Instructions for one language, package or folder | `.claude/rules/<topic>.md` with `paths` | Only when Claude works with matching files |
| Multi-step procedures, such as a release checklist | A skill in `.claude/skills/` | Only when invoked |
| An existing document Claude should always see, such as a README | An `@path` import in CLAUDE.md | With the file that imports it |

Only the path-scoped rules files and skills reduce what loads in every session. Unscoped rules files and imports organize content without making it smaller.

## Rules Files

Claude Code finds every `.md` file under `.claude/rules/`, including subfolders. Don't import rules files from CLAUDE.md: they load on their own, and an import loads a path-scoped file in every session.

### Path-scoped rules

Add `paths` frontmatter on the first line of the file. Use a YAML list or a comma-separated string of glob patterns:

```markdown
---
paths:
  - "src/api/**/*.ts"
  - "src/api/**/*.test.ts"
---

# API Conventions

- Return errors as { error: { code, message } }
- Validate request bodies with the schemas in src/api/schemas/
```

The key is `paths`. Claude Code loads a rules file without `paths` at launch, so a file that uses `glob` or `globs` instead loads in every session.

### Glob patterns

| Pattern | Matches |
|---|---|
| `"**/*.{ts,tsx}"` | TypeScript files anywhere |
| `"**/*.test.{ts,js}"` | Test files |
| `"src/api/**"` | Everything under src/api |
| `"packages/web/**"` | One package in a monorepo |

Patterns resolve from the folder that contains the rule's `.claude` folder. Avoid patterns like `"**/*"` that match everything. They make a path-scoped file load almost everywhere, and claudelint's `claude-md-glob-pattern-too-broad` rule reports them.

### Size

A path-scoped rules file is cut off after 40,000 characters with a 200K context window, and Claude sees only the start unless it reads the rest. Keep each file to one topic and well under that limit.

### Naming and grouping

- Use descriptive kebab-case names: `api-conventions.md`, `database-migrations.md`, `react-components.md`
- Avoid generic names like `rules.md` or `misc.md`
- Keep tightly coupled content together. Three 20-line git files are harder to maintain than one 60-line `git-workflow.md`
- Define each instruction once. Duplicates in CLAUDE.md and a rules file can drift apart and contradict each other

## Imports

Write an import as `@` followed by a path, anywhere in CLAUDE.md:

```text
See @README.md for the project overview and @package.json for npm scripts.

# Git
- Workflow: @docs/git-instructions.md
```

- Relative paths resolve from the file that contains the import.
- Imports inside code spans and fenced code blocks are ignored, so `` `@README.md` `` stays literal.
- For a path with spaces, put a backslash before each space: `@Design\ Docs/api.md`.
- `@import` is not a keyword. It refers to a file named `import`, so `@import docs/git.md` doesn't load `docs/git.md`.

### What imports don't do

Imported files load with the file that imports them. Splitting CLAUDE.md into imported files makes it easier to edit but doesn't reduce what loads in every session. Use path-scoped rules files or skills for that.

### Depth and cycles

Imported files can import other files, up to four hops from the CLAUDE.md that starts the chain. Claude Code doesn't load files past that, and claudelint's `claude-md-import-depth-exceeded` rule reports them.

Avoid cycles, where a file imports itself through other files. Import shared content from one place instead:

```text
Before (circular):
CLAUDE.md -> @docs/git.md -> @docs/testing.md -> @docs/git.md

After:
CLAUDE.md -> @docs/git.md
CLAUDE.md -> @docs/testing.md
```

## Organizing CLAUDE.md

- Put project-specific context first: what the project is, how to build and test it
- Group related instructions under a few headings instead of many small ones
- Write directives ("Run npm test before committing") rather than descriptions ("Testing is important")
- Leave out what Claude can work out from the code, such as directory listings and dependency lists

## Quick Decision Tree

```text
Does this instruction matter in every session?
├─ Yes: keep it in CLAUDE.md (or an unscoped rules file, for readability)
└─ No: does it apply to specific files or folders?
    ├─ Yes: path-scoped rules file
    └─ No: is it a procedure Claude runs on request?
        ├─ Yes: skill
        └─ No: is it something Claude already does?
            ├─ Yes: remove it
            └─ No: keep it in CLAUDE.md
```
