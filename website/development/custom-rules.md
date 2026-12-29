---
description: Build custom claudelint validation rules for your team or project. Learn the Rule interface, validation patterns, auto-fix, configurable options, and testing strategies.
---

# Write a custom rule

`check-all` loads project rule modules before validating the configuration. Review their code before you run them, even if the rules are disabled. The optional [startup check](/integrations/hooks#quick-setup) uses `--no-custom-rules` to skip those modules.

Use a custom rule for a project convention. To change the rules shipped with claudelint, see [contributing a built-in rule](/development/contributing#adding-validation-rules).

## Quick start

This example asks for a cross-reference section in every skill. [Install the CLI](/guide/getting-started) as a project dependency and create `.claudelint/rules/require-skill-see-also.ts`. Export a named `rule` object.

The examples use the public `Rule` and `RuleContext` types. Version 0.18.0 doesn’t export them. On that release, use a JavaScript module, omit the `import type` line and remove the `: Rule` annotation. The helper import stays the same.

```typescript
import type { Rule } from 'claude-code-lint';
import { hasHeading } from 'claude-code-lint/utils';

export const rule: Rule = {
  meta: {
    id: 'require-skill-see-also',
    name: 'Require Skill See Also',
    description: 'SKILL.md must have a ## See Also section for cross-referencing related skills',
    category: 'Skills',
    severity: 'warn',
    fixable: false,
  },

  validate: async (context) => {
    if (!context.filePath.endsWith('SKILL.md')) {
      return;
    }

    if (!hasHeading(context.fileContent, 'See Also', 2)) {
      context.report({
        message: 'Missing ## See Also section',
        line: 1,
        fix: 'Add a ## See Also section linking to related skills',
      });
    }
  },
};
```

## Directory Structure

Custom rules are automatically discovered in `.claudelint/rules/`:

```text
your-project/
├── .claudelint/
│   └── rules/
│       ├── team-rule.ts
│       ├── project-rule.ts
│       └── conventions/
│           └── naming-rule.ts
├── CLAUDE.md
└── .claudelintrc.json
```

- Rules can be organized in subdirectories
- Both `.ts` and `.js` files are supported
- `.d.ts`, `.test.ts`, and `.spec.ts` files are automatically excluded

## Valid Categories

Custom rules must use one of the built-in categories. The category determines which validator executes your rule.

| Category | Description |
|----------|-------------|
| `CLAUDE.md` | Project instruction files and path-scoped rules |
| `Skills` | Rules for skill definitions (SKILL.md) |
| `Settings` | Rules for settings files |
| `Hooks` | Rules for hook configurations |
| `MCP` | Rules for MCP server configurations |
| `Plugin` | Rules for plugin manifests |
| `Commands` | Rules for command definitions |
| `Agents` | Rules for Claude Code subagent definitions |
| `Approvals` | Rules for [approval policies and classifiers](/validators/approvals) |
| `OutputStyles` | Rules for output style configurations |
| `LSP` | Rules for LSP server configurations |

## Examples

For pattern matching, automatic fixes and configurable options, see [custom rule examples](/development/custom-rules-examples). These versions import the public package. Built-in rules and the repository's own examples can import the source tree directly.

## Configuration

Enable the rule in the project’s `.claudelintrc.json`. Add the entry to your existing `rules` object if one exists.

```json
{
  "extends": "claudelint:recommended",
  "rules": {
    "require-skill-see-also": "warn"
  }
}
```

## Testing

In a test project, save this file as `.agents/skills/report/SKILL.md`.

```markdown
---
name: report
description: Summarize the current project status.
---

# Status report

List the changes since the last release.
```

From the root of the test project, run the command that discovers and registers custom rules.

```bash
npx --no claudelint check-all --verbose --no-cache
```

Look for `require-skill-see-also` and `Missing ## See Also section`. Add a `## See Also` heading and a reference to a related skill. Run the check again and confirm that the warning disappears.

`validate-config` and `list-rules` know the built-in registry. Use `check-all` to verify local rule IDs. See [troubleshooting](/development/custom-rules-troubleshooting) if the rule fails to load.

## Helper Library

claudelint provides utility functions for common validation tasks like heading detection, pattern matching, frontmatter parsing, and file system operations. See the [Helper Library Reference](/development/helper-library) for the complete API.

## See Also

- [Rule System](/development/rule-system) - Rule interface, registry, and validation patterns
- [Helper Library Reference](/development/helper-library) - Utility functions for custom rules
- [Built-in Rules](/rules/overview) - Examples of rule implementations
- [Contributing Guide](/development/contributing) - How to contribute rules to claudelint
- [Example rules on GitHub](https://github.com/pdugan20/claudelint/tree/main/.claudelint/rules) - Working custom rules
