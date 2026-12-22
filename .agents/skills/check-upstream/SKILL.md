---
name: check-upstream
description: Refreshes the upstream docs baseline for Claude Code, Codex, Agent Skills and Agent Plugins, runs the conformance check, and recommends schema and rule updates. Use when asked to "check for upstream changes", "check schema drift", "are our schemas up to date", or "what is new in Claude Code" or Codex.
---

# Check Upstream

Detects new documentation surface and drift between the official docs and claudelint's
schemas, then recommends concrete updates. It watches four sources: Claude Code's docs,
Codex's docs, the Agent Skills specification and the Agent Plugins specification.

The deterministic half of this system runs in CI. This skill adds the judgment the
scripts deliberately do not attempt: reading the prose diff and deciding what it
means for claudelint.

## Usage

Run this skill when asked to check for upstream changes, verify schemas are up to
date, or find out what changed in Claude Code's documentation.

### Step 1: Refresh the baseline

Run `npm run upstream:refresh`. To review one site at a time, pass
`-- --source <id>` with one or more of `claude-code`, `codex`, `agent-skills` and
`agent-plugins`, comma-separated.

Watch for two things in the output:

- `[NEW PAGE] <source>: <page> (NOT WATCHED ...)` - a docs page appeared that
  claudelint does not watch. This is how a whole feature (such as plugin dependencies)
  arrives. Read the page and decide whether it belongs in `src/upstream/watchlist.ts`.
  The Codex index covers all of ChatGPT's docs, so most new Codex pages won't be
  relevant. Look for ones about AGENTS.md, skills, plugins, hooks, MCP or `config.toml`.
- `Extractor guard tripped` - the extractor stopped finding facts on a page. Upstream
  changed format. Fix the extractor in
  [scripts/upstream/extract.ts](../../../scripts/upstream/extract.ts). Do NOT lower
  `minFacts` to make it pass; that disables the detector.

### Step 2: Read the prose diff

Run `git diff -- docs-baseline/`.

This step is not optional, and it is not a skim. The refresh detects new pages and changed facts. The offline checks cover hook events,
tool names, scoped schema field tables, and documented examples. They cannot establish
constraints stated only in prose, and that class of change
causes real bugs: the mintlify-docs install failure came from one sentence, "a bare
string with only the plugin name".

So read the diff for both - changed fields and changed sentences. For each meaningful
change, ask: does claudelint model this? Could a user violate it and have us report
success?

The tests in `tests/upstream/` check Codex MCP keys, hook events and examples,
plugin settings and the instruction budget against the baseline. Read the prose
and fact diff for `codex-*` pages too. It can reveal new behavior and constraints
that these tests don't cover.

### Step 3: Run the conformance check

Run `npm run check:upstream`, build the CLI, then run
`npm test -- --no-file-parallelism tests/upstream` and `npm run check:schema-docs-coverage`.

`check:upstream` covers hook events. The upstream tests also check tool names, schema
keys, nested settings paths, field examples without silent stripping, and complete
examples through the CLI. Scoped table bindings and extraction floors fail when the
document layout changes. These checks supplement the prose review in Step 2; they
do not establish complete semantic conformance.

- `documented-not-modeled` - upstream documents a hook event we do not model. Add it to
  the Zod schema, the manual schema in `schemas/`, and the website docs, then run
  `npm run check:schema-sync`.
- `modeled-not-documented` - we model a hook event the docs do not document. Treat this
  as a probable hallucination. Verify against the official page before assuming it is
  real. If it is a deliberate claudelint extension, add it to `src/upstream/extensions.ts`
  with a reason. Never silence it by deleting the check.

### Step 4: Report

Summarize: new pages, conformance findings, prose constraints worth a new rule, and a
recommended action for each. Do not change schemas without saying what you are changing
and why.

## Important

- Never add a schema field that is not in the official docs. A previous session
  hallucinated five skill frontmatter fields. `src/upstream/extensions.ts` plus the
  `modeled-not-documented` check exist to make that mistake mechanically visible.
- Accepting a baseline refresh is a deliberate act: review `git diff -- docs-baseline/`
  before committing it.

## See also

- `docs/projects/upstream-watch.md` - design and rationale
- `src/upstream/watchlist.ts` - watched pages and their minFacts guards
- `npm run check:upstream` - the offline conformance gate, also run on every PR
