# Develop the claudelint plugin

Work from the repository root. Both agents use the skills under `skills/<name>/SKILL.md`.

| File | Purpose |
|---|---|
| `plugin.json` | Portable Agent Plugins manifest |
| `.claude-plugin/plugin.json` | Claude Code manifest |
| `.codex-plugin/plugin.json` | Codex manifest |
| `.claude-plugin/marketplace.json` | Repository marketplace metadata |
| `.claude-plugin/scripts/check-dependency.js` | Claude Code session dependency check |
| `.claude-plugin/scripts/resolve-cli.js` | Find the installed package without running it. The hook and the skills use this lookup. |
| `.claude-plugin/scripts/semver.js` | Version validation and comparison shared with the CLI. Keep this file dependency-free for standalone installs. |

## Verify a change

Use the [contributor setup](../CONTRIBUTING.md#getting-started). Replace `your-skill` with the directory you changed.

```bash
npm run build
node bin/claudelint validate-plugin
node bin/claudelint validate-skills --path skills/your-skill
npm run sync:versions:check
npm run test:skills:automated
npm test -- --no-file-parallelism tests/skills/metadata.test.ts
```

To try the checkout in a Claude Code session, run `claude --plugin-dir .`. Confirm the expected skill appears and try `/claudelint:validate-all`. For a marketplace installation, use the [host instructions](https://claudelint.com/integrations/claude-code-plugin) and record the version you tested. A marketplace copy can differ from your checkout.

Only the read-only lookup belongs in a skill's Bash grants. Test that a session without execution approval stops after discovery. For a second run, verify the install against a trusted package and approve the command for its exact path. The shell scripts are standalone entry points for users who already trust the installed CLI.

If a skill is missing, confirm the directory, manifest and installation scope. Restart the session and inspect that plugin's status before reinstalling anything. Keep other plugins and their caches intact.

## Release

Follow the [release runbook](../docs/releasing.md). Version synchronization covers the manifests and dependency check. The tag workflow attaches the plugin archive to the release.
