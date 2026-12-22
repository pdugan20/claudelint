# Test projects

Use these fixtures to reproduce a lint result or test a skill against a small project.

| Project | What to expect |
|---|---|
| [valid-complete](valid-complete/README.md) | The included Claude Code files pass without warnings. |
| [invalid-all-categories](invalid-all-categories/README.md) | A mix of errors and warnings, including a missing import and a deprecated commands directory. |
| [custom-rules-violation](custom-rules-violation/) | A local rule reports the missing Commands section in `CLAUDE.md`. |
| [react-typescript-bloated](react-typescript-bloated/README.md) | The `optimize-instructions` skill can move repeated advice out of `CLAUDE.md` into focused rules. |

## Run the integration tests

From the repository root, build the CLI and run the [fixture tests](../../integration/fixture-projects.test.ts).

```bash
npm run build
npm test -- --no-file-parallelism tests/integration/fixture-projects.test.ts
```

To inspect an individual result, change to the fixture’s directory. For example, the following check should exit with status 1.

```bash
(cd tests/fixtures/projects/invalid-all-categories && node ../../../../bin/claudelint check-all --no-cache)
```

The integration test pins the expected error and warning totals. When a rule changes those totals, inspect the new findings before updating the assertions. Add a check for the rule ID if the new finding is intentional.

The fixture names predate some validators. For Approvals, `npm run check:docs` checks the published policy examples in a temporary directory after the [site build](../../../website/AGENTS.md).

## Test a skill

Follow the [manual testing instructions](../../../scripts/test/manual/README.md) to set up an isolated copy. Compare the optimized React project with its `.expected/` files. Review which instructions moved and whether the project still explains how to build and test.

Keep new fixtures small and include the files each example references. Document the expected behavior here and in the fixture, then add a test or manual verification step.
