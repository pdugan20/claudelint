---
description: Run the project's claudelint version in GitHub Actions, GitLab CI or a pre-commit hook. Set a warning threshold and keep the lint result visible.
---

# Run claudelint in CI

[Install claudelint](/guide/getting-started) as a development dependency. Commit your lockfile and configuration. For Codex instructions, confirm `codex` is in [targets](/guide/configuration#targets). A successful job can still have checked zero files.

## GitHub Actions

### Basic setup

Save this as `.github/workflows/claudelint.yml` in a project with a `package-lock.json`. It checks the full project and fails on errors or warnings. To block merges, select the `claudelint` job as a required check in your repository.

```yaml
name: Lint agent files

on: [push, pull_request]

permissions:
  contents: read

jobs:
  claudelint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npx claudelint check-all --format github --max-warnings 0
```

The `github` formatter produces annotations directly. For code scanning, see [Publish SARIF](/integrations/sarif). Keep a required check that preserves the lint exit code even if you also upload a report.

### Changed files only

For a faster optional check on pull requests, fetch the base branch and history. In a job that runs on `pull_request`, replace the checkout step with the first step below. Use the second after Node.js setup and `npm ci`.

```yaml
- uses: actions/checkout@v6
  with:
    fetch-depth: 0

- name: Check changes since the pull request base
  env:
    BASE_SHA: ${{ github.event.pull_request.base.sha }}
  run: npx claudelint check-all --since "$BASE_SHA" --format github --max-warnings 0
```

Keep the full check for shared configuration, imports and nested instruction files. Changing a root `AGENTS.md` can affect a whole package. A filter limited to Markdown or JSON misses Codex TOML, Claude Approvals YAML and skill scripts.

### Selective validators

Run `npx claudelint validate-approvals` to check [policies and classifiers](/validators/approvals) alone. See [file discovery](/guide/file-discovery) for the full list and [exit codes](/guide/cli-reference#exit-codes) for warning behavior.

### Caching

The example caches npm downloads. `check-all` uses its own local result cache. For a fresh comparison, run `npx claudelint check-all --no-cache`. [How cache invalidation works](/development/internals).

## GitLab CI

For an npm project, add this job to `.gitlab-ci.yml`.

```yaml
claudelint:
  image: node:24
  script:
    - npm ci
    - npx claudelint check-all --max-warnings 0
```

## Git hooks

Run `npx --no claudelint check-all` in a pre-commit hook after installing dependencies. This checks the working tree, which can include unstaged edits. `check-all` does not accept a list of filenames.

### Pre-commit (Python)

```yaml
repos:
  - repo: local
    hooks:
      - id: claudelint
        name: Check agent files
        language: system
        entry: npx --no claudelint check-all
        pass_filenames: false
```

## Configuration

### Exit codes

Remove `--max-warnings 0` to allow warnings. For example, to flag long skills for review without failing the job, run `npx claudelint check-all` with this `.claudelintrc.json`.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "skill-body-too-long": {
      "severity": "warn",
      "options": { "maxLines": 600 }
    }
  }
}
```

Use `npx claudelint validate-config` to check the file, then run the job's command locally. See [the CLI reference](/guide/cli-reference#exit-codes) for empty input, invalid options and configuration errors.

## Monorepo support

Run from the root to include shared instructions. To check individual packages, see [workspace selection and configuration inheritance](/integrations/monorepos).
