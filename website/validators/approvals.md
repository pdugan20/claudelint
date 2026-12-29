---
description: Validate Claude Approvals policy files and classifier definitions for unknown keys, missing required keys, and values outside their documented ranges.
---

# Approvals Validator

The Approvals validator checks [Claude Approvals](https://code.claude.com/docs/en/approvals) files: each policy file, `.claude/approvals.yml`, and each custom classifier definition, `.claude/classifiers/<name>/def.yml`.

## What It Checks

- Policy file keys at the top level, on rules, and in `verdict`, `override`, `findings`, and `reuse`. Approvals refuses a file that has an unknown key
- Required keys: `version` and `rules` in the file, and `purpose`, `paths`, and a `verdict`, `advisory`, or `findings` on each rule, unless the rule copies them from a local with `use`
- `claude` and `seats` in a rule's verdict, including that `seats` is refused with `claude: blocks`
- `paths` patterns, such as a folder written as `dir/` instead of `dir/**`
- `mode`, `nested`, and `run` values, `max_age`, and the documented size and count limits
- Classifier definitions: `version`, `description`, and `model`, a `prompt` key or a `prompt.md` beside `def.yml`, output and input names and values, `tools` entries, and `budget`

Values written as `"@name"` locals are accepted wherever the policy file reference allows them. Conditions in `if`, overrides, and `reuse` are checked for type and length only.

## Which Files Are Checked

- `.claude/approvals.yml` in the repository root and in any subdirectory
- `.claude/approvals.yaml` where the same directory has no `.claude/approvals.yml`, because Approvals reads it only then
- `.claude/classifiers/<name>/def.yml` in the repository root

## Rules

<!--@include: ../data/featured/approvals.md-->

## CLI Usage

```bash
npx --no claudelint validate-approvals
npx --no claudelint validate-approvals --verbose
```

## See Also

- [Claude Approvals policy file reference](https://code.claude.com/docs/en/approvals-policy) - Official policy file documentation
- [Claude Approvals classifiers](https://code.claude.com/docs/en/approvals-classifiers) - Official classifier documentation
- [Configuration](/guide/configuration) - Customize rule severity
