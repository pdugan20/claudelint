# Releasing claudelint

The npm release happens in two places:

- **Locally** — `release-it` runs lint/test/build, bumps the version, generates the CHANGELOG entry, syncs versions to plugin/marketplace files, commits, tags, and pushes.
- **In CI** — `.github/workflows/publish.yml` triggers on the tag push, publishes to npm with OIDC trusted publishing + provenance, then creates a GitHub Release from the CHANGELOG entry. The release also gets `claudelint-plugin.zip` attached (`npm run package:plugin`) so users can trial the plugin via `claude --plugin-url` without registering the marketplace.

## Before a release

Start on a clean, up-to-date default branch. Review the changes since the last tag. Keep migrations and retired command names in the release notes.

1. Run `npm run sync:versions:check`. The package, Claude Code, portable and Codex plugin manifests, marketplace entry and dependency check should agree. The release hook synchronizes them after the bump.
2. Refresh the Claude Code reference with `npm run upstream:refresh -- --source claude-code` and review `git diff -- docs-baseline/`. Resolve any drift before tagging. Run `npm run check:constants` with a signed-in Claude Code CLI as described in [Verifying constants](../CONTRIBUTING.md#verifying-constants-maintainers-only). Confirm that both the tool inventory and the model check pass. The command excludes configured MCP servers and reads the full tool table from the local baseline.
3. Follow the [documentation checks](../CONTRIBUTING.md#documentation) and run `npm run check:upstream`. Review any changes to file discovery, targets, presets, flags, schemas or skills against the README, guides, plugin catalog, CLI help and share images.
4. Pack the candidate locally with `npm pack --ignore-scripts --pack-destination <temporary-directory>`. Try the first check in a new project and in an existing mixed project with a custom preset and hooks. Verify coverage, preserve existing settings and review the file diff.
5. Follow the same path through `llms.txt`, the exported Markdown and `setup-guide.md`. Compare IDs, counts, JSON and exit status with the candidate. Verify an affected integration in its host. For changed API options, run the example and check its effect. Update the [option support table](https://claudelint.com/api/types#claudelintoptions). Remove any temporary archive from the release checkout before proceeding.
6. Inspect `npm run release:dry`. Check the proposed version and migration notes. The changelog is generated from commits.

## Normal release

Choose one release command. `npm run release:patch` is for fixes, `npm run release:minor` for features and `npm run release:major` for breaking releases. `npm run release` prompts for the version.

[release-it](../.release-it.cjs) runs the local checks, updates the changelog and version, synchronizes manifests and pushes the commit and tag. Local npm publishing and GitHub release creation are disabled. The [tag workflow](../.github/workflows/publish.yml) owns both.

After the push, identify the run for that tag with `gh run list --workflow=publish.yml`. Follow it with `gh run watch <run-id> --exit-status`, then [verify the release](#verifying-a-release).

## If publish fails

**Read this section before touching `publish.yml`.** Four independent things must be right at the same time. Toggling one in isolation can mask whether a different one is broken — that's how the workflow drifted into 5+ failed releases in May 2026.

### 1. npm trusted publisher must be configured for this exact repo

- URL: <https://www.npmjs.com/package/claude-code-lint/access> → Trusted Publisher
- Required values:
  - Organization or user: `pdugan20`
  - Repository: `claudelint`
  - Workflow filename: `publish.yml`
  - Environment: blank
- **Symptom of failure**: `npm error 404 Not Found - PUT https://registry.npmjs.org/claude-code-lint`. The 404 is misleading — npm returns it when the OIDC subject doesn't match a configured trusted publisher.
- **Fix**: delete the existing trusted publisher and re-add it. Clicking Save on the existing one does not always clear stale backend state.

### 2. Do NOT add `npm install -g npm@latest` to the workflow

- **Symptom**: `npm error code MODULE_NOT_FOUND` / `Cannot find module 'promise-retry'` in the npm self-upgrade step
- **Why**: npm's self-upgrade currently crashes mid-bootstrap on the GitHub Actions runner image
- **Fix**: don't try to upgrade npm. The bundled npm is sufficient (see #4).

### 3. Do NOT set `registry-url` on `actions/setup-node`

- **Symptom**: `npm error code ENEEDAUTH` *or* the same misleading 404 from #1
- **Historical cause**: older `setup-node` versions with `registry-url` wrote an `.npmrc` containing `_authToken=${NODE_AUTH_TOKEN}` and exported a placeholder token when none was set. npm attempted token authentication instead of OIDC. [setup-node v7 removed the placeholder export](https://github.com/actions/setup-node/releases/tag/v7.0.0); this repository retains the tested token-free configuration with `registry-url` omitted.
- **Fix**: omit `registry-url` entirely. npm publishes to `https://registry.npmjs.org/` by default.

### 4. Runner must use Node 24+ (for npm 11.5+)

- **Symptom**: `npm error code ENEEDAUTH`. Provenance signing succeeds (you'll see `npm notice publish Signed provenance statement`) but the publish itself fails with no auth.
- **Why**: OIDC trusted publishing requires npm to auto-fetch the GitHub Actions OIDC token and exchange it with the registry. That auto-fetch logic was added in npm 11.5+. The bundled npm 10.9.7 (from Node 22) only supports the *provenance signing* half of OIDC, not the *trusted-publishing auth* half.
- **Fix**: `node-version: '24'` on `actions/setup-node` (Node 24 LTS ships with npm 11+).
- **Trap**: provenance signing succeeding in the logs does **not** mean OIDC is fully working. They're two independent halves.

## Why the local v0.4.0 tag is on a March commit

The local `v0.4.0` git tag points at the actual commit that's published on npm (gitHead `6d03b10b`, March 23 2026), not at the most recent commit titled `chore: release v0.4.0`. During the May 2026 publish-pipeline debugging, the v0.4.0 tag was briefly moved to a today-commit that never made it to npm; we restored the tag to the truthful commit so `git show v0.4.0` matches what users actually downloaded.

If you ever need to recover the relationship: `npm view claude-code-lint@<version> gitHead` returns the commit npm received.

## Verifying a release

After CI completes:

```bash
npm view claude-code-lint@<version> dist          # should show attestations.provenance + signatures
npm view claude-code-lint dist-tags               # latest should match the new version
gh release view v<version>                        # GitHub release exists
gh release view v<version> --json assets --jq '.assets[].name'   # lists claudelint-plugin.zip
```

After the public tag exists and the installation checks pass, follow the [marketplace release instructions](https://github.com/pdugan20/plugins/blob/main/RELEASING.md) to update the Claude Code and Codex source pins. Check the installed version in each host. If either check fails, keep the previous pins until the installation works.

If `dist-tags.latest` did not auto-update (rare but seen with v0.4.0):

```bash
npm dist-tag add claude-code-lint@<version> latest
```
