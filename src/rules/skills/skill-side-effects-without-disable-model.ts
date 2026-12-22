/**
 * Rule: skill-side-effects-without-disable-model
 *
 * Warns when allowed-tools includes unscoped Bash without
 * disable-model-invocation: true. Skills listed in allowed-tools bypass
 * Claude Code's normal permission prompts. Unscoped Bash grants unrestricted
 * shell execution — the only tool that can reach outside the working directory.
 *
 * Scoped Bash (e.g., Bash(npm:*)) is already restricted by its pattern.
 * Edit/Write are confined to the working directory by Claude Code's security
 * model. Read/Grep/Glob are read-only and require no approval regardless.
 *
 * See: https://docs.anthropic.com/en/docs/claude-code/skills
 * See: https://docs.anthropic.com/en/docs/claude-code/permissions
 */

import { Rule, RuleContext } from '../../types/rule';
import { extractFrontmatter, getFrontmatterFieldLine } from '../../utils/formats/markdown';

export const rule: Rule = {
  meta: {
    id: 'skill-side-effects-without-disable-model',
    name: 'Skill Side Effects Without Disable Model',
    description: 'Skills with unrestricted Bash access should require explicit invocation',
    category: 'Skills',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/skills/skill-side-effects-without-disable-model',
    docs: {
      strict: true,
      summary:
        'Warns when skills with unscoped Bash in `allowed-tools` do not set `disable-model-invocation` to true.',
      rationale:
        "Tools listed in `allowed-tools` bypass Claude Code's normal permission prompts when the skill is active. " +
        'Unscoped `Bash` grants unrestricted shell execution — the only tool that can reach outside the working ' +
        'directory. Scoped variants like `Bash(npm:*)` restrict commands to a specific pattern. ' +
        "Edit and Write are confined to the working directory by Claude Code's security model. " +
        'Read, Grep, and Glob are read-only tools that require no approval regardless.',
      details:
        'A skill that lists `Bash` or `Bash(*)` in `allowed-tools` can run arbitrary shell ' +
        'commands while active. claudelint warns if Claude Code can invoke that skill ' +
        'automatically.\n\n' +
        'A scoped entry such as `Bash(npm run *)` limits which commands the skill can run and ' +
        'passes this check.',
      examples: {
        incorrect: [
          {
            description: 'Unscoped Bash without disable-model-invocation',
            code:
              '---\nname: deploy-app\ndescription: Deploys the application\n' +
              'allowed-tools:\n  - Bash\n  - Read\n---',
          },
          {
            description: 'Bash(*) is equivalent to unscoped Bash',
            code:
              '---\nname: run-anything\ndescription: Runs arbitrary commands\n' +
              'allowed-tools:\n  - Bash(*)\n---',
          },
        ],
        correct: [
          {
            description: 'Unscoped Bash with disable-model-invocation',
            code: '---\nname: deploy-app\ndescription: Deploys the application\ndisable-model-invocation: true\nallowed-tools:\n  - Bash\n  - Read\n---',
          },
          {
            description: 'Scoped Bash — restricted to specific commands',
            code: '---\nname: lint-code\ndescription: Runs the linter\nallowed-tools:\n  - Bash(npm run lint*)\n---',
          },
        ],
      },
      howToFix:
        'Restrict `Bash` to the commands the skill needs, or set `disable-model-invocation: ' +
        'true` so users start it explicitly with `/skill-name`.',
      relatedRules: ['skill-allowed-tools', 'skill-dangerous-command'],
    },
  },
  validate: (context: RuleContext) => {
    const { frontmatter } = extractFrontmatter(context.fileContent);

    if (!frontmatter) {
      return;
    }

    const allowedTools = frontmatter['allowed-tools'];

    // Skip if no allowed-tools
    if (!allowedTools || !Array.isArray(allowedTools) || allowedTools.length === 0) {
      return;
    }

    // Only flag unscoped Bash — the one tool that can escape the working directory.
    // Bash(*) is equivalent to unscoped Bash per the Claude Code docs.
    // Scoped Bash (e.g., Bash(npm:*)) is already restricted by its pattern.
    // Edit/Write are confined to the working directory by Claude Code's security model.
    // Read/Grep/Glob are read-only and require no approval regardless.
    const hasUnscopedBash = allowedTools.some((tool) => {
      if (typeof tool !== 'string') return false;
      return tool === 'Bash' || tool === 'Bash(*)';
    });

    if (!hasUnscopedBash) {
      return;
    }

    // Check if disable-model-invocation is set
    if (frontmatter['disable-model-invocation'] !== true) {
      const line = getFrontmatterFieldLine(context.fileContent, 'allowed-tools');
      context.report({
        message: 'Unscoped Bash in allowed-tools without disable-model-invocation',
        line,
        fix: 'Scope Bash to specific commands (e.g., Bash(npm run *)) or add disable-model-invocation: true',
      });
    }
  },
};
