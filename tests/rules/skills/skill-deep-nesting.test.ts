/**
 * Tests for skill-deep-nesting rule
 */

import { mkdir, symlink } from 'fs/promises';
import { join } from 'path';
import { setupTestDir } from '../../helpers/test-utils';
import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/skills/skill-deep-nesting';

const ruleTester = new ClaudeLintRuleTester();

describe('skill-deep-nesting', () => {
  const { getTestDir } = setupTestDir();

  it('reports only depths beyond the allowed maximum', async () => {
    const filePath = join(getTestDir(), 'SKILL.md');
    await mkdir(join(getTestDir(), 'one', 'two'), { recursive: true });
    await ruleTester.run('skill-deep-nesting', rule, {
      valid: [{ filePath, content: '', options: { maxDepth: 2 } }],
      invalid: [
        {
          filePath,
          content: '',
          options: { maxDepth: 1 },
          errors: [{ message: 'Nesting too deep (2/1 levels)' }],
        },
      ],
    });
  });

  it('measures actual depth above 20 and skips dependency folders and symlinks', async () => {
    const root = getTestDir();
    const filePath = join(root, 'SKILL.md');
    const deepest = join(root, ...Array<string>(21).fill('d'));
    await mkdir(join(deepest, 'node_modules', 'pkg'), { recursive: true });
    await symlink(root, join(deepest, 'back'), 'dir');
    await ruleTester.run('skill-deep-nesting', rule, {
      valid: [{ filePath, content: '', options: { maxDepth: 21 } }],
      invalid: [
        {
          filePath,
          content: '',
          options: { maxDepth: 20 },
          errors: [{ message: 'Nesting too deep (21/20 levels)' }],
        },
      ],
    });
  });

  it('should pass validation tests', async () => {
    await ruleTester.run('skill-deep-nesting', rule, {
      valid: [
        // Not a SKILL.md file
        {
          content: '---\nname: test\n---\n# Test',
          filePath: '/test/README.md',
        },

        // SKILL.md but directory doesn't exist (test ignores errors)
        {
          content: '---\nname: test\n---\n# Skill',
          filePath: '/nonexistent/SKILL.md',
        },
      ],

      invalid: [],
    });
  });
});
