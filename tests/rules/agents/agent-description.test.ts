/**
 * Tests for agent-description rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/agents/agent-description';

const ruleTester = new ClaudeLintRuleTester();

describe('agent-description', () => {
  it('counts one character for each Unicode code point at the boundary', async () => {
    const glyph = '\u{1F4CA}';
    const filePath = '/test/agents/my-agent.md';
    const sample = (n: number) => ({
      filePath,
      content: '---\nname: demo\ndescription: ' + glyph.repeat(n) + '\n---\n# Demo',
    });
    await ruleTester.run('agent-description', rule, {
      valid: [sample(10)],
      invalid: [{ ...sample(9), errors: [{ message: 'at least 10 characters' }] }],
    });
  });

  it('should pass validation tests', async () => {
    await ruleTester.run('agent-description', rule, {
      valid: [
        {
          content: '---\nname: my-agent\ndescription: Validates Claude configuration files\n---\n# Agent',
          filePath: '/test/agents/my-agent.md',
        },
        {
          content:
            '---\nname: my-agent\ndescription: >\n  Use this agent when the user wants help.\n\n  <example>\n  user: "Help me"\n  </example>\n---\n# Agent',
          filePath: '/test/agents/my-agent.md',
        },
      ],

      invalid: [
        {
          content: '---\nname: my-agent\ndescription: Too short\n---\n# Agent',
          filePath: '/test/agents/my-agent.md',
          errors: [{ message: 'at least 10 characters' }],
        },
      ],
    });
  });
});
