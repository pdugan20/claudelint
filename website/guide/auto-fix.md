---
description: Automatically fix claudelint validation issues using --fix. Preview changes with --fix-dry-run, apply fixes safely, and learn which rules are fixable.
---

# Auto-fix

Use `check-all` to fix issues across the project. [Formatting](/integrations/npm-scripts) is a separate operation. Individual `validate-*` commands report findings without applying fixes.

## Usage

### Preview fixes

```bash
npx --no claudelint check-all --fix-dry-run
```

Suppose `.agents/skills/release-notes/SKILL.md` declares a different name from its directory. The [name check](/rules/skills/skill-name-directory-mismatch) runs with the recommended preset. Look for this change in the preview.

```diff
-name: wrong-name
+name: release-notes
```

The preview leaves the file untouched. An outstanding error can still give the command a nonzero exit code.

### Apply fixes

Review the proposed changes first. The following command writes **all eligible fixes** in the project.

```bash
npx --no claudelint check-all --fix
```

Inspect the diff and run `npx --no claudelint check-all` again to see what remains.

### Fix by Severity

```bash
# Fix only errors
claudelint check-all --fix --fix-type errors

# Fix only warnings
claudelint check-all --fix --fix-type warnings

# Fix all (default)
claudelint check-all --fix --fix-type all
```

## Fixable rules

Use `npx --no claudelint list-rules --fixable` or the [rules index](/rules/overview) to find automatic fixes. Other findings, such as a [circular import](/rules/claude-md/claude-md-import-circular), need your judgment.

Keep unrelated work separate. To undo a change, revert just the affected lines after reviewing the diff.
