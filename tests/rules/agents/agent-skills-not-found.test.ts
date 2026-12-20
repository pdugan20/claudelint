/**
 * Tests for agent-skills-not-found rule
 */

import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { setupTestDir } from '../../helpers/test-utils';
import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/agents/agent-skills-not-found';

const ruleTester = new ClaudeLintRuleTester();

describe('agent-skills-not-found', () => {
  const { getTestDir } = setupTestDir();

  it('reports a missing skill among installed skills', async () => {
    const dir = join(getTestDir(), '.claude', 'skills', 'installed');
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'SKILL.md'), '# Installed');
    const filePath = join(getTestDir(), '.claude', 'agents', 'deploy.md');
    await ruleTester.run('agent-skills-not-found', rule, {
      valid: [{ filePath, content: '---\nskills: [installed]\n---' }],
      invalid: [
        {
          filePath: filePath.replaceAll('/', '\\'),
          content: '---\nskills: [installed, missing]\n---',
          errors: [{ message: 'Referenced skill not found: missing' }],
        },
        {
          filePath,
          content: '---\nskills: [installed, missing]\n---',
          errors: [{ message: 'Referenced skill not found: missing' }],
        },
      ],
    });
  });

  it('should pass when no skills specified', async () => {
    await ruleTester.run('agent-skills-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude/agents/my-agent.md',
          content: `---
name: my-agent
description: Test agent
---

# System Prompt

This agent has no skills.`,
        },
      ],
      invalid: [],
    });
  });

  it('should skip non-agent files', async () => {
    await ruleTester.run('agent-skills-not-found', rule, {
      valid: [
        {
          filePath: '/test/random-file.md',
          content: `---
skills:
  - does-not-exist
---`,
        },
      ],
      invalid: [],
    });
  });

  it('should skip files not in .claude/agents/', async () => {
    await ruleTester.run('agent-skills-not-found', rule, {
      valid: [
        {
          filePath: '/test/agents/my-agent.md',
          content: `---
skills:
  - does-not-exist
---`,
        },
      ],
      invalid: [],
    });
  });

  it('should handle empty skills array', async () => {
    await ruleTester.run('agent-skills-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude/agents/my-agent.md',
          content: `---
name: my-agent
skills: []
---`,
        },
      ],
      invalid: [],
    });
  });

  it('should skip non-string skill values', async () => {
    await ruleTester.run('agent-skills-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude/agents/my-agent.md',
          content: `---
name: my-agent
skills:
  - 123
  - true
---`,
        },
      ],
      invalid: [],
    });
  });
});
