/**
 * Tests for agent-body-too-short rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/agents/agent-body-too-short';

const ruleTester = new ClaudeLintRuleTester();

describe('agent-body-too-short', () => {
  it('counts one character for each Unicode code point at the boundary', async () => {
    const glyph = '\u{1F4CA}';
    const filePath = '.claude/agents/demo.md';
    const sample = (n: number) => ({
      filePath,
      options: { minLength: 10 },
      content: '---\nname: demo\n---\n' + glyph.repeat(n),
    });
    await ruleTester.run('agent-body-too-short', rule, {
      valid: [sample(10)],
      invalid: [{ ...sample(9), errors: [{ message: '9/10 characters' }] }],
    });
  });

  it('should pass validation tests', async () => {
    await ruleTester.run('agent-body-too-short', rule, {
      valid: [
        {
          filePath: '.claude/agents/test-agent.md',
          content: `---
name: test-agent
description: Test agent
---

This is a detailed agent with substantial body content that provides comprehensive instructions and guidance for the agent's behavior and capabilities.`,
        },
        {
          filePath: '.claude/agents/test-agent.md',
          options: { minLength: 20 },
          content: `---
name: test-agent
description: Test agent
---

This is long enough.`,
        },
        {
          filePath: '.claude/agents/test-agent.json',
          content: `---
name: test-agent
---

Short`,
        },
      ],
      invalid: [
        {
          filePath: '.claude/agents/test-agent.md',
          content: `---
name: test-agent
description: Test agent
---

Short body.`,
          errors: [{ message: 'Body too short' }],
        },
        {
          filePath: '.claude/agents/test-agent.md',
          options: { minLength: 100 },
          content: `---
name: test-agent
description: Test agent
---

This is a medium-length body that is longer than 50 characters.`,
          errors: [{ message: '/100 characters)' }],
        },
        {
          filePath: '.claude/agents/test-agent.md',
          content: `---
name: test-agent
description: Test agent
---
`,
          errors: [{ message: 'Body too short' }],
        },
      ],
    });
  });
});
