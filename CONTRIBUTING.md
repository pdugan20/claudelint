# Contributing to claudelint

## Quick start for contributors

Start with [local setup](#getting-started), then choose what you want to contribute.

- [Add a built-in rule](#adding-validation-rules)
- [Contribute a plugin skill](#contributing-skills)
- [Change the public API](#public-api-changes)
- [Update documentation and examples](#documentation)

To enforce a convention in just your project, [write a custom rule](https://claudelint.com/development/custom-rules).

## Code of Conduct

This project adheres to a Code of Conduct that all contributors are expected to follow. Please read [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before contributing.

## Getting Started

### Prerequisites

- Node.js 26.15.1 (run `nvm install && nvm use`). Development also accepts any version in
  `^22.22.2 || ^24.15.0 || >=26.0.0`.
- npm 11+
- Git

The development toolchain uses the Node version in `.nvmrc`. npm 11+ checks the
`devEngines` requirement before install/run commands. This contributor requirement
does not change the published CLI’s minimum of Node.js 22.13.0.

### Setup Development Environment

1. Fork the repository on GitHub
2. Clone your fork locally:

   ```bash
   git clone https://github.com/YOUR_USERNAME/claudelint.git
   cd claudelint
   ```

3. Install dependencies:

   ```bash
   npm ci
   ```

4. Build the project:

   ```bash
   npm run build
   ```

5. Run tests to verify setup:

   ```bash
   npm test
   ```

6. Set up git hooks (runs automatically on install):

   ```bash
   npm run setup:hooks
   ```

## Development Workflow

### Making Changes

1. Create a new branch for your feature or fix:

   ```bash
   git checkout -b feature/your-feature-name
   ```

2. Make your changes following the code style guidelines below

3. Add or update tests for your changes

4. Run the full test suite:

   ```bash
   npm test
   ```

5. Run linting and formatting:

   ```bash
   npm run lint
   npm run format:check
   ```

6. Run validation on the project itself (dogfooding):

   ```bash
   npm run validate
   ```

**See the [CLI Reference](https://claudelint.com/guide/cli-reference) for complete command reference.**

### Code Style Guidelines

- Follow TypeScript best practices
- Use `unknown` instead of `any` for unknown types
- Add JSDoc comments to all public APIs
- Keep functions small and focused
- Write descriptive variable and function names
- Use proper type guards when narrowing types

### Diagnostic Collection Guidelines

**IMPORTANT**: Library code MUST NOT use `console` directly.

See the [Internals Guide](https://claudelint.com/development/internals#diagnostic-collection) for full details.

**Use DiagnosticCollector instead**:

```typescript
import { DiagnosticCollector } from '../utils/diagnostics';

// In functions
export function myFunction(
  param: string,
  diagnostics?: DiagnosticCollector
): Result {
  if (invalid) {
    diagnostics?.warn(
      'Invalid param',
      'MyFunction',
      'MY_001'
    );
  }
}

// In classes
export class MyClass {
  constructor(private diagnostics?: DiagnosticCollector) {}

  myMethod() {
    this.diagnostics?.error(
      'Operation failed',
      'MyClass',
      'MY_002'
    );
  }
}
```

**Why**:

- Makes library testable (no console spam during tests)
- Allows programmatic usage (consumers control output)
- Provides structured diagnostics with source tracking
- Follows industry standards (ESLint, TypeScript, Webpack)

**Where console IS allowed**:

- CLI layer only: `src/cli/utils/logger.ts`
- Output formatting: `src/utils/reporting/`
- Script utilities: `scripts/util/logger.ts`

**Enforcement**:

Library code is checked in CI and pre-commit hooks:

```bash
npm run check:logger-usage
```

### Testing Guidelines

- Write unit tests for all new validators
- Add integration tests for CLI commands
- Aim for 80%+ code coverage
- Test error conditions and edge cases
- Use descriptive test names

### Verifying Constants (Maintainers Only)

Install [Claude Code](https://code.claude.com/) and check your sign-in with `claude auth status`. The combined check makes one live request using the CLI's configured authentication. Regular tests use fixtures and do not require a Claude account.

**When to verify:**

- **Before releases** (required)
- After Claude Code updates
- Every 90 days (recommended)
- When users report validation issues

**How to verify:**

```bash
# Verify all constants
npm run check:constants

# Or individually
npm run check:tool-names
npm run check:model-names
```

The check starts Claude Code in safe mode with `--strict-mcp-config` and reads the built-in tools from the session's initialization event. Available tools vary by platform and session. The check also compares the full [tools reference](https://code.claude.com/docs/en/tools-reference) in `docs-baseline/` with `ToolNames` and the exceptions in `scripts/upstream/tool-names.ts`. For [models](https://code.claude.com/docs/en/sub-agents#choose-a-model), Claude reports the aliases its Agent tool accepts. The check adds `inherit` for frontmatter.

If the check reports drift, compare the names with the official references. For a tool missing from the reference, verify the name in the CLI's initialization event and confirm Claude honors a permission rule for it. Record that evidence in `KNOWN_TOOL_EXTENSIONS` when adding the name. Run `npm test` and repeat `npm run check:constants`.

If the live query fails, check the installed CLI version and sign-in before retrying. A manual comparison with the references can help diagnose the failure. Record it separately from a successful live check.

### Commit Message Guidelines

Follow conventional commit format:

```text
type(scope): subject

body (optional)

footer (optional)
```

Types:

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `test`: Test changes
- `refactor`: Code refactoring
- `chore`: Build/tooling changes
- `perf`: Performance improvements

Examples:

- `feat(validators): add MCP server validator`
- `fix(cli): handle missing config file gracefully`
- `docs(readme): update installation instructions`

## Project Structure

```text
claudelint/
├── src/
│   ├── validators/      # Validator implementations
│   ├── utils/           # Utility functions
│   └── cli.ts           # CLI entry point
├── tests/
│   ├── validators/      # Validator tests
│   ├── utils/           # Utility tests
│   └── integration/     # Integration tests
├── docs/projects/       # Internal project tracking
├── website/             # Documentation site (claudelint.com)
├── skills/              # Shared plugin skills
├── plugin.json          # Portable manifest
├── .codex-plugin/       # Codex manifest
├── .claude-plugin/      # Claude Code manifests and dependency check
└── scripts/             # Build and automation scripts
```

## Adding validation rules

1. Create `src/rules/<category>/<rule-id>.ts`. Use a stable ID and supply the name, category, severity, fixability and validation function.
2. Add [`meta.docs`](https://claudelint.com/development/overview#ruledocumentation-schema) with correct and incorrect examples. Document configurable options and preset membership.
3. Add focused tests under `tests/rules/<category>/`. Include valid and invalid inputs and check any automatic fix.
4. Run `npm run generate:types` and `npm run docs:generate`. Review the generated registry, rule IDs, presets, rule pages and summaries with the source changes.
5. Run the focused tests, [documentation checks](#documentation) and `npm run validate`.

See [the rule system](https://claudelint.com/development/rule-system) for implementation patterns.

### Rule page standards

Write the page in the rule metadata. The generator supplies the title, badges and links.

- Keep `meta.description` on one line, at most 100 characters. State what the rule checks.
- Aim for 40–60 words in `docs.details`. Shorter is fine for a simple rule. Explain the scope and important exceptions. Describe shared behavior once. When behavior differs, use separate **Claude Code** and **Codex** paragraphs.
- Give a concrete repair in `docs.howToFix`. Keep option syntax in the options section. Supply `summary`, `rationale` and `relatedRules`.
- Include a labeled incorrect example and a corresponding correct example. Show the smallest change that fixes the issue. State any nondefault limits or file locations the reader needs.
- For each active rule, include nonempty `valid` and `invalid` case arrays in `ruleTester.run()` across its test file. Use `new ClaudeLintRuleTester(new ClaudeLint({ config: {} }))` for schema-only diagnostics. For retired IDs, document migration and test configuration compatibility.

Run `npm run check:rule-docs` and `npm run check:rule-coverage`. CI blocks incomplete metadata, long headers, missing cases and stale pages. The audit warns above 80 words for details, 50 for fixes or two examples of either kind. Keep extra examples when they cover distinct behavior. Add self-contained samples to `tests/scripts/rule-examples.test.ts` and use fixtures for multi-file cases.

## Contributing skills

Plugin skills live in `skills/<name>/SKILL.md`. A repository’s `.agents/skills/` and `.claude/skills/` are for local development.

1. Pick a specific, action-oriented name that matches the directory. Describe what the skill does and when to invoke it. Include realistic trigger phrases.
2. For a complex workflow, include an example and troubleshooting guidance. Move long reference material into accompanying files.
3. Build the CLI, then run `node bin/claudelint validate-skills --path skills/your-skill` with the real directory name.
4. Update the [project skills table](README.md#plugin-skills), the [plugin README](.claude-plugin/README.md#skills-included) and the [plugin guide](website/integrations/claude-code-plugin.md).
5. Test the intended workflow and requests that should leave the skill inactive. Report which hosts you tested and any changes the skill makes.

See [plugin development](.claude-plugin/DEVELOPMENT.md) for local checks and the manifest layout.

## Rule Deprecation Policy

When a rule needs to be changed or removed, follow this deprecation policy to give users time to migrate their configurations.

### When to Deprecate Rules

Deprecate a rule when:

- The rule validates a field that no longer exists in the official spec
- The rule's behavior is being merged into another rule
- The rule's validation logic is fundamentally flawed and needs a complete rewrite
- The rule is being split into multiple focused rules

**Do not deprecate** for minor fixes, bug fixes, or improved error messages - these should be updated in place.

### How to Mark a Rule as Deprecated

Add a `deprecated` field to the rule's metadata. Use boolean for simple cases, or `DeprecationInfo` object for full metadata:

```typescript
// Simple deprecation (boolean)
export const rule: Rule = {
  meta: {
    id: 'old-rule-name',
    name: 'Old Rule Name',
    description: 'Description',
    category: 'Category',
    severity: 'warn',
    fixable: false,
    deprecated: true,  // Simple boolean
    since: '0.1.0',
  },
  validate: async (context) => {
    // Rule still executes but shows deprecation warning
  },
};

// Full deprecation metadata (recommended)
export const rule: Rule = {
  meta: {
    id: 'old-rule-name',
    name: 'Old Rule Name',
    description: 'Description',
    category: 'Category',
    severity: 'warn',
    fixable: false,
    deprecated: {
      reason: 'This rule validates a field that was removed from the spec',
      replacedBy: 'new-rule-name',        // Single replacement
      // OR: replacedBy: ['rule-1', 'rule-2'],  // Multiple replacements
      deprecatedSince: '0.3.0',
      removeInVersion: '1.0.0',           // When it will be removed
      // OR: removeInVersion: null,       // Retained indefinitely
      url: 'https://claudelint.com/guide/troubleshooting',
    },
    since: '0.1.0',
  },
  validate: async (context) => {
    // Rule still executes but shows deprecation warning
  },
};
```

### Deprecation Lifecycle

Follow this timeline for deprecating rules:

1. **Deprecate (Minor Version)**
   - Add `deprecated` metadata to the rule
   - Rule still executes normally but shows warnings
   - Document in CHANGELOG.md under "Deprecated" section
   - Add migration guide (if replacedBy exists)

2. **Warn (2+ Minor Versions)**
   - Keep the rule for at least 2 minor versions after deprecation
   - Users see warnings when they use deprecated rules
   - `claudelint check-deprecated` shows all deprecated rules in config
   - `claudelint migrate` can auto-update configs (1:1 replacements only)

3. **Remove (Next Major Version)**
   - Remove the rule implementation in next major version (e.g., 1.0.0)
   - Document in CHANGELOG.md under "Breaking Changes"
   - Add to migration guide for major version

**Exception:** Rules deprecated before 1.0.0 may be removed in 1.0.0 if they validate non-existent fields.

### Replacement Scenarios

#### 1:1 Replacement (Single Rule)

```typescript
deprecated: {
  reason: 'Field was renamed in official spec',
  replacedBy: 'new-rule-name',
}
```

Users: Run `claudelint migrate` to auto-update configs.

#### 1:Many Replacement (Multiple Rules)

```typescript
deprecated: {
  reason: 'Rule was split into multiple focused rules',
  replacedBy: ['rule-1', 'rule-2', 'rule-3'],
}
```

Users: Must manually update configs. `claudelint migrate` will warn about this.

#### No Replacement (Removal)

```typescript
deprecated: {
  reason: 'Field no longer exists in official spec',
  // No replacedBy field
}
```

Users: Remove rule from config. `claudelint migrate` will suggest removal.

#### Retained Indefinitely

```typescript
deprecated: {
  reason: 'Deprecated but kept for backward compatibility',
  removeInVersion: null,  // Will never be removed
}
```

Users: Can keep using but should migrate to new approach when possible.

### User-Facing Commands

Users can manage deprecated rules with these commands:

- `claudelint check-deprecated` - List all deprecated rules in config
- `claudelint check-all --no-deprecated-warnings` - Suppress deprecation warnings
- `claudelint check-all --error-on-deprecated` - Treat deprecated rules as errors (CI mode)
- `claudelint migrate` - Auto-update config files (1:1 replacements)
- `claudelint migrate --dry-run` - Preview changes without writing

### Testing Deprecated Rules

Continue testing deprecated rules until removal:

```typescript
describe('old-rule-name (deprecated)', () => {
  it('should still validate correctly', async () => {
    // Test the rule's core functionality
  });

  it('should be marked as deprecated', () => {
    const rule = RuleRegistry.getRule('old-rule-name');
    expect(isRuleDeprecated(rule)).toBe(true);
  });

  it('should have replacement info', () => {
    const rule = RuleRegistry.getRule('old-rule-name');
    const info = getDeprecationInfo(rule);
    expect(info?.replacedBy).toBeDefined();
  });
});
```

## Submitting Pull Requests

1. Push your changes to your fork:

   ```bash
   git push origin feature/your-feature-name
   ```

2. Open a pull request on GitHub

3. Fill out the PR template (summary, type of change, test plan, checklist)

4. Ensure your PR title follows [Conventional Commits](https://www.conventionalcommits.org/) format (e.g., `feat: add new rule`) — this is enforced by CI

5. Wait for CI checks to pass

6. Address any review feedback

7. Once approved, a maintainer will merge your PR

## Reporting Issues

### Bug Reports

Include:

- claudelint version (`claudelint --version`)
- Node.js version (`node --version`)
- Operating system
- Steps to reproduce
- Expected vs actual behavior
- Error messages or logs

### Feature Requests

Include:

- Use case description
- Proposed solution
- Alternative solutions considered
- Impact on existing functionality

## Public API Changes

If your PR changes the public API (adds/removes/modifies exports from `src/index.ts` or types in `src/api/`):

1. **Update the API report:**

   ```bash
   npm run check:api-report:update
   ```

   This regenerates `etc/claude-code-lint.api.md`. Commit the updated report alongside your code changes.

2. **Update the snapshot test** — run `npm test -- tests/api/api-surface.test.ts --update` if you intentionally added or removed exports.

3. **Add JSDoc comments** to any new public exports (enforced by ESLint).

4. **Update type assertions** in `src/index.test-d.ts` if you changed function signatures.

5. **Update documentation pages** in `website/api/` to reflect the change.

CI will fail if the API report is stale, the export snapshot doesn't match, or public exports lack JSDoc.

## Documentation

The [website](https://claudelint.com) lives in `website/`. Keep the [README](README.md) installation steps, CLI examples and skill names current. Update the [CLI reference](https://claudelint.com/guide/cli-reference) and runnable examples when behavior changes. The [rules index](https://claudelint.com/rules/overview) and [featured cards](website/data/featured) come from the generator.

- Change rule facts in `src/rules/`, featured selections in `scripts/generate/rule-docs.ts` and shared paths in `website/data/file-types.md`.
- Show essential commands and links in Markdown so the individual page exports and `llms-full.txt` retain them. Use `website/public/setup-guide.md` for agent setup.
- Use complete TypeScript programs for API examples. Mark reference signatures as `[Signature]`. The example check reads the Markdown and resolves the package’s public exports from `dist/`. It also compares the [documented interfaces](website/api/types.md) with the package declarations.

Run these checks from the repository root.

```bash
npm run build
npm run check:api-examples
npm run docs:build
npm run check:docs
```

Use `npm run docs:dev` to preview the site. Check a relevant search, command, link and exported Markdown page. Review generated changes and include them in the same commit as their source.

## Release process

Maintainers should follow the [release runbook](docs/releasing.md) for release checks, version synchronization, publishing and verification.

## Getting Help

- Read the [documentation](https://claudelint.com)
- Search [existing issues](https://github.com/pdugan20/claudelint/issues)
- Ask in [discussions](https://github.com/pdugan20/claudelint/discussions)
- Open a new issue if needed

## License

By contributing to claudelint, you agree that your contributions will be licensed under the MIT License.
