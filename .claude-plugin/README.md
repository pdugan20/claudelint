# claudelint plugin

Run claudelint from Claude Code. The plugin uses the same CLI and project configuration as a terminal check.

1. [Install the CLI](https://claudelint.com/guide/getting-started).
2. [Install the plugin](https://claudelint.com/integrations/claude-code-plugin).
3. Run `/claudelint:validate-all` in Claude Code.

See the [skill catalog](https://claudelint.com/integrations/claude-code-plugin#skills) for focused checks, formatting and help reorganizing `CLAUDE.md`.

The Claude Code dependency check looks for the CLI. To run lint automatically, configure a separate [startup hook](https://claudelint.com/integrations/hooks).

[Plugin development](DEVELOPMENT.md) · [Contributing](../CONTRIBUTING.md) · [License](../LICENSE)
