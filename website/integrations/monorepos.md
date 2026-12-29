---
description: Configure claudelint for monorepos using config inheritance, workspace detection, and per-package validation with pnpm, npm, or Yarn workspaces.
---

# Monorepo Support

A root check discovers nested files. Select a workspace when you want to run a check in a specific package.

## File discovery

Run `npx --no claudelint check-all` from the root to include nested `CLAUDE.md` files and skills. See [File Discovery](/guide/file-discovery) for supported paths.

## Quick Start

### 1. Config Inheritance

Share configuration across packages using the `extends` field:

```json
{
  "extends": "./base-config.json",
  "rules": {
    "claude-md-size": "warn"
  }
}
```

### 2. Workspace Validation

Validate specific packages or all packages in your monorepo:

```bash
claudelint check-all --workspace my-package

claudelint check-all --workspaces
```

## Configuration Inheritance

### Basic Usage

Create a base configuration that child packages can extend:

```json
{
  "extends": "../.claudelintrc.json",
  "rules": {
    "skill-missing-version": "error"
  }
}
```

### Supported Formats

**Relative paths:**

```json
{
  "extends": "../../.claudelintrc.json"
}
```

**Node modules packages:**

::: code-group

```json [Unscoped]
{
  "extends": "claudelint-config-standard"
}
```

```json [Scoped]
{
  "extends": "@company/claudelint-config"
}
```

:::

**Multiple extends:**

```json
{
  "extends": ["./base.json", "./strict.json"]
}
```

### Merge Behavior

When extending configs, claudelint merges configurations in this order:

1. Base config (first in extends array)
2. Additional extended configs (in order)
3. Current config (overrides everything)

Each field type merges differently:

| Field | Strategy |
|-------|----------|
| `rules` | Deep merged (child can override specific rules) |
| `overrides` | Arrays concatenated (all overrides apply) |
| `ignorePatterns` | Arrays concatenated and deduplicated |
| `output` | Child completely replaces parent |
| Scalars | Child value wins |

### Example Monorepo Structure

```text
monorepo/
├── CLAUDE.md                   # Root project context
├── .claudelintrc.json          # Root config
├── pnpm-workspace.yaml
├── packages/
│   ├── app-1/
│   │   ├── CLAUDE.md           # Package-specific context
│   │   └── .claudelintrc.json  # Extends root
│   └── app-2/
│       ├── CLAUDE.md           # Package-specific context
│       └── .claudelintrc.json  # Extends root
└── libs/
    └── shared/
        ├── CLAUDE.md           # Package-specific context
        └── .claudelintrc.json  # Extends root
```

::: code-group

```json [Root config]
{
  "rules": {
    "claude-md-size": "warn",
    "skill-missing-version": "error"
  },
  "ignorePatterns": [
    "node_modules/**",
    "dist/**"
  ]
}
```

```json [App package]
{
  "extends": "../../.claudelintrc.json"
}
```

```json [Test utils (relaxed)]
{
  "extends": "../../.claudelintrc.json",
  "rules": {
    "claude-md-size": "warn"
  }
}
```

:::

## Workspace Detection

claudelint automatically detects monorepo workspaces from:

- pnpm-workspace.yaml (pnpm)
- package.json workspaces field (npm/Yarn)

### Supported Package Managers

::: code-group

```yaml [pnpm]
packages:
  - 'packages/*'
  - 'apps/*'
```

```json [npm]
{
  "workspaces": [
    "packages/*",
    "apps/*"
  ]
}
```

```json [Yarn]
{
  "workspaces": {
    "packages": [
      "packages/*",
      "apps/*"
    ]
  }
}
```

:::

### CLI Flags

**Validate specific package:**

```bash
claudelint check-all --workspace my-package
```

This checks the package whose directory is named `my-package`. If two packages share a directory name, claudelint lists the matching paths and exits with code 2. Select one with a path relative to the workspace root, such as `claudelint check-all --workspace apps/docs`. You can run that command from any package.

**Validate all packages:**

```bash
claudelint check-all --workspaces
```

Each package uses its own configuration and project directory. When one package contains another, the nested package owns its files. Selecting the parent skips the nested package. Stdin filenames resolve from the selected package directory. If the package has no config, claudelint searches parent directories. Use `extends` to inherit settings explicitly. File references in nested instructions can point to files relative to the package root.

Each package can load its own rules from `.claudelint/rules/` alongside the workspace root’s rules. A package rule ID that conflicts with a root rule fails the check. Packages that load custom rules skip the result cache so edits to those rules take effect on the next run.

The workspace root sets the default output format for the combined report. Pass `--format json` to get one document with totals and package names. A warning limit on the command line applies to the combined count. Without it, both package limits and the workspace limit apply.

Exclusions at the workspace root and in the package both apply to validation and fixes. Use `--changed` or `--since` to narrow the files checked in each package. Run `--fix-dry-run` to preview edits across packages before using `--fix`.

## Troubleshooting

### No workspace detected

**Problem:** claudelint can't find a workspace configuration in the current directory.

Workspace detection looks for `pnpm-workspace.yaml` or a `workspaces` field in `package.json`.

**Solution:** Run the command from your monorepo root where the workspace config file exists.

### Package not found

**Problem:** `--workspace` flag references a package name that doesn't match any workspace.

The error output lists available packages for reference.

Pass a path from the list under `Available packages` to `--workspace`.

### Extended config not found

**Problem:** A `.claudelintrc.json` uses `extends` to reference a config file that doesn't exist.

**Solution:** Check that the relative path is correct and the target file exists on disk.

### Circular dependency

**Problem:** Config `extends` chain creates a cycle (A extends B, B extends A).

**Solution:** Remove the circular reference so the extends chain forms a tree.

## Share rules across packages

If multiple packages repeat the same rules, move the common settings to the root `.claudelintrc.json`. In each package, extend the root file and keep package-specific overrides. For example, `packages/web/.claudelintrc.json` can inherit all the shared rules with this configuration.

```json
{
  "extends": "../../.claudelintrc.json"
}
```

Run `npx --no claudelint check-all --workspaces` from the root and compare the findings for each package.

## Best Practices

1. **Keep root config minimal** - only shared rules
2. **Use extends for consistency** - avoid duplicating rules
3. **Override sparingly** - only when packages truly differ
4. **Test with --workspaces** - catch issues across all packages
5. **Version shared configs** - treat them like dependencies
6. **Document overrides** - explain why packages differ

## FAQ

<script setup>
const faqItems = [
  { q: "Can I use extends without workspaces?", a: "Yes. Config inheritance works in any repository, not just monorepos." },
  { q: "Can I extend from npm packages?", a: "Yes. Install the package and reference it by name in your config." },
  { q: "Do recursive extends work?", a: "Yes. Configs can extend other configs that also use extends. Circular dependencies are detected and prevented." },
  { q: "Can I override inherited rules?", a: "Yes. Rules in the child config always override rules from extended configs." },
  { q: "What if a package has no config?", a: "claudelint searches up the directory tree for the nearest .claudelintrc.json file, just like ESLint." },
  { q: "Can I use --workspace without a monorepo?", a: "No. The --workspace and --workspaces flags require a workspace configuration (pnpm-workspace.yaml or package.json workspaces)." },
  { q: "How do ignore patterns merge?", a: "Ignore patterns are concatenated and deduplicated. Both parent and child patterns apply." },
  { q: "Can I disable an inherited rule?", a: "Yes. Set it to \"off\" in the child config." },
]
</script>

<FaqList variant="divider" :items="faqItems" />

<llm-only>

Can I use extends without workspaces?

Yes. Config inheritance works in any repository, not just monorepos.

Can I extend from npm packages?

Yes. Install the package and reference it by name in your config.

Do recursive extends work?

Yes. Configs can extend other configs that also use extends. Circular dependencies are detected and prevented.

Can I override inherited rules?

Yes. Rules in the child config always override rules from extended configs.

What if a package has no config?

claudelint searches up the directory tree for the nearest .claudelintrc.json file, just like ESLint.

Can I use --workspace without a monorepo?

No. The --workspace and --workspaces flags require a workspace configuration (pnpm-workspace.yaml or package.json workspaces).

How do ignore patterns merge?

Ignore patterns are concatenated and deduplicated. Both parent and child patterns apply.

Can I disable an inherited rule?

Yes. Set it to "off" in the child config.

</llm-only>

## Related Documentation

- [Configuration Reference](/guide/configuration)
- [Rules Reference](/rules/overview)
- [CLI Reference](/guide/cli-reference)
