# Troubleshooting

Solutions for common problems when using the optimize-instructions skill.
For the full optimization workflow, see the [main skill](../SKILL.md).

## Skill won't run - "claudelint command not found"

**Problem:** You see "Error: claudelint CLI not installed" when running the skill.

**Solution:** Install the claudelint npm package:

```bash
npm install --save-dev claude-code-lint
```

The optimize-instructions skill requires the claudelint CLI to run validation. The skill checks for this dependency automatically.

## A rules file loads in every session

**Problem:** Content moved into `.claude/rules/` still loads when Claude works on unrelated files.

**Possible causes:**

1. **No `paths` frontmatter.** Rules files without `paths` load at launch, like CLAUDE.md.
2. **The wrong key.** A file with `glob:` or `globs:` and no `paths:` has no path scope. Use `paths:`.
3. **Frontmatter not on the first line.** The opening `---` must be the file's first line.
4. **CLAUDE.md imports the rules file.** An `@path` import loads it with CLAUDE.md in every session. Remove the import, since rules files load on their own.

```markdown
---
paths:
  - "src/api/**"
---

# API Conventions
```

## Validation still reports the file as too long

**Problem:** You moved content out, but `claude-md-size` still reports CLAUDE.md.

**Possible causes:**

1. **The content is still there.** Check `wc -l -m CLAUDE.md` and confirm the moved sections were removed.
2. **A rules file is over the limit.** Each file is checked on its own: `wc -m .claude/rules/*.md`.
3. **Generic content remains.** Size problems often need both moving content and removing bloat.

## Skill suggests removing content I want to keep

**Problem:** Skill identifies "generic advice" that's actually important for your project.

**Solution:** Tell Claude which content to keep:

- "Keep the git workflow section, it's project-specific"
- "Don't remove the testing rules, our project has unique requirements"

Claude will adjust recommendations based on your feedback. The skill suggests removals but always asks before making changes.

## Circular import reported

**Problem:** Validation reports a circular import, such as `docs/a.md -> docs/b.md -> docs/a.md`.

**Solution:** Import shared files from one place. Imported files shouldn't import each other back:

```text
GOOD: CLAUDE.md -> @docs/git.md
GOOD: CLAUDE.md -> @docs/testing.md
BAD:  docs/git.md -> @docs/testing.md -> @docs/git.md
```

## Skill creates too many small files

**Problem:** Skill split content into many small rules files, making them hard to maintain.

**Solution:** Ask Claude to consolidate related files:

- "Merge the three git files into one git-workflow.md"
- "Combine testing-unit.md and testing-integration.md"

Each file should cover a complete topic. Only split out content that applies to specific paths.
