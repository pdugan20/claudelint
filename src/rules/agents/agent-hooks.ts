/**
 * Rule: agent-hooks
 *
 * Agent hooks must be an object with event name keys
 *
 * Check the nested schema before validating handler fields.
 */

import { Rule, RuleContext } from '../../types/rule';
import { AgentFrontmatterSchema } from '../../schemas/agent-frontmatter.schema';
import { extractFrontmatter, getFrontmatterFieldLine } from '../../utils/formats/markdown';
import { validateSettingsHooks } from '../../utils/validators/helpers';

const hooksSchema = AgentFrontmatterSchema.shape.hooks.unwrap().strict();

export const rule: Rule = {
  meta: {
    id: 'agent-hooks',
    name: 'Agent Hooks Format',
    description: 'Agent hooks must be an object with event name keys',
    category: 'Agents',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/agents/agent-hooks',
    docs: {
      recommended: true,
      summary:
        'Validates that agent hooks are a properly formatted object ' + 'with event name keys.',
      rationale:
        'Malformed hook objects cause runtime errors when the agent framework tries to register event handlers.',
      details:
        'In agent frontmatter, `hooks` maps [event ' +
        'names](https://claudelint.com/api/schemas#hook-events) to lists of matcher groups. ' +
        'Each group contains its own `hooks` list of handlers. For example, a `PreToolUse` ' +
        'group can match `Bash` and run a command before the tool starts.',
      examples: {
        incorrect: [
          {
            description: 'Hooks defined as an array instead of an object',
            code:
              '---\nname: build-agent\n' +
              'description: Runs build pipelines\n' +
              'hooks:\n  - PreToolUse\n  - PostToolUse\n---',
          },
          {
            description: 'Hooks defined as a plain string',
            code:
              '---\nname: build-agent\n' +
              'description: Runs build pipelines\n' +
              'hooks: PreToolUse\n---',
          },
        ],
        correct: [
          {
            description: 'Command nested inside a matcher group',
            code: '---\nname: build-agent\ndescription: Runs build pipelines\nhooks:\n  PreToolUse:\n    - matcher: Bash\n      hooks:\n        - type: command\n          command: echo "pre-check"\n---',
            language: 'yaml',
          },
        ],
      },
      howToFix:
        'Nest each handler under the matcher group’s `hooks` key. Give command handlers a ' +
        '`type` of `command` and a command to run.',
      relatedRules: ['hooks-invalid-event'],
    },
  },
  validate: (context: RuleContext) => {
    const { frontmatter } = extractFrontmatter(context.fileContent);

    if (!frontmatter || frontmatter.hooks === undefined) {
      return;
    }

    const line = getFrontmatterFieldLine(context.fileContent, 'hooks');
    const result = hooksSchema.safeParse(frontmatter.hooks);

    if (!result.success) {
      const issue = result.error.issues[0];
      const message =
        issue.code === 'unrecognized_keys'
          ? `Unknown hook event: ${issue.keys.join(', ')}`
          : issue.message;
      context.report({ message, line });
      return;
    }

    for (const issue of validateSettingsHooks(result.data)) {
      context.report({ message: issue.message, line });
    }
  },
};
