---
outline: 2
description: Set up a local claudelint checkout and verify a rule, plugin skill or documentation change.
---

# Contribute to claudelint

The [repository contributor guide](https://github.com/pdugan20/claudelint/blob/main/CONTRIBUTING.md) covers setup, testing and pull requests. Start there for the full checklist.

## Getting started

Use the version in `.nvmrc` and npm 11 or later. Run these commands in your checkout.

```bash
npm ci
npm run build
npm test
```

## Previewing linter output

Use `node bin/claudelint check-all --no-cache` to run your build against the repository. Use [the CLI reference](/guide/cli-reference) to choose a specific validator.

## Diagnostic collection

Report findings through `context.report`. See [diagnostic collection](/development/internals#diagnostic-collection) for library messages.

## Commit messages

Use Conventional Commits, for example `docs: explain Codex instruction selection`. See the [contributor guide](https://github.com/pdugan20/claudelint/blob/main/CONTRIBUTING.md#commit-message-guidelines).

## Adding validation rules

For a built-in rule, [follow the rule checklist](https://github.com/pdugan20/claudelint/blob/main/CONTRIBUTING.md#adding-validation-rules). For a rule that belongs only to your project, [write a custom rule](/development/custom-rules).

### Rule docs metadata

Edit `meta.docs` in the TypeScript rule source. Include a failing example, a correction and a specific explanation of what changes. See the [metadata fields](/development/overview#ruledocumentation-schema) and [rule system](/development/rule-system).

## Contributing skills

Add plugin skills under `skills/`. After building, replace `your-skill` with your directory name.

```bash
node bin/claudelint validate-skills --path skills/your-skill
```

Update the [plugin catalog](/integrations/claude-code-plugin#skills) and [test the skill](https://github.com/pdugan20/claudelint/blob/main/.claude-plugin/DEVELOPMENT.md) on the intended hosts.

## Documentation website

Run `npm run docs:dev` to preview your edits. For a built-in rule, regenerate the registry with `npm run generate:types` and the reference with `npm run docs:generate`. Use the [documentation checklist](https://github.com/pdugan20/claudelint/blob/main/CONTRIBUTING.md#documentation) to verify the published examples, links and agent exports.
