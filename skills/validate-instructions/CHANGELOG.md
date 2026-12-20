# Changelog

All notable changes to this skill will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.1] - 2026-12-20

### Fixed

- The skill finds the project’s installed CLI even when it is missing from `PATH`. It asks you to verify and approve the installation before running it.

## [2.0.0] - 2026-12-18

### Changed

- Renamed from `validate-cc-md`, which still works for one release. The description covers AGENTS.md and Codex's size limit.

## [1.1.0] - 2026-12-18

### Changed

- Size guidance follows Claude Code's docs and the `claude-md-size` rule (40,000 characters per file). The 30KB and 50KB thresholds are gone.
- Imports are written `@path`, and examples explain that `.claude/rules/` files don't need to be imported.
- Inline disable examples use full rule IDs, and exit codes match the CLI.

## [1.0.0] - 2026-02-01

### Added

- Initial release
