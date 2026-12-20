# Changelog

All notable changes to the optimize-instructions skill will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this skill adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.0.2] - 2026-12-20

### Fixed

- The skill finds the project’s installed CLI even when it is missing from `PATH`. It asks you to verify and approve the installation before running it.

## [3.0.1] - 2026-12-19

### Fixed

- The file type reference now uses the supported rule options format.

## [3.0.0] - 2026-12-18

### Changed

- Renamed from `optimize-cc-md`, which still works for one release.

## [2.0.0] - 2026-12-18

### Changed

- Recommends moving area-specific instructions into `.claude/rules/` files with `paths` frontmatter, and procedures into skills. Earlier versions split content into imported files, which Claude Code loads with CLAUDE.md, so it didn't reduce what loads.
- Rules files use `paths` frontmatter. Earlier versions wrote `glob:`, which Claude Code doesn't read.
- Imports are written `@path`. Earlier versions wrote `@import path`, which Claude Code reads as an import of a file named `import`.
- Size guidance follows Claude Code's docs: under 200 lines per CLAUDE.md, and 40,000 characters per file that loads on demand. The 30KB and 50KB thresholds are gone.
- `import-patterns.md` and `organization-guide.md` are replaced by `rules-and-imports.md`.

## [1.0.0] - Unreleased

### Added

- Initial release of optimize-cc-md skill
- Interactive CLAUDE.md optimization workflow
- Integration with claudelint validation
- Support for creating @import files
- Three reference guides: size-optimization, import-patterns, organization-guide
