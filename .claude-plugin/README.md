# claudelint plugin

Run claudelint from Claude Code or Codex. The plugin uses the same CLI and project configuration as a terminal check.

1. [Install the CLI and choose your agents](https://claudelint.com/guide/getting-started).
2. [Install the plugin](https://claudelint.com/integrations/claude-code-plugin) in the host you use.
3. Run `/claudelint:validate-all` in Claude Code or `$validate-all` in Codex. Check the file count and active instruction targets.

See the [skill catalog](https://claudelint.com/integrations/claude-code-plugin#skills) for focused checks, formatting and help reorganizing `CLAUDE.md`.

The Claude Code dependency check looks for the CLI. To run lint automatically, configure a separate [startup hook](https://claudelint.com/integrations/hooks).

[Plugin development](DEVELOPMENT.md) · [Contributing](../CONTRIBUTING.md) · [License](../LICENSE)
