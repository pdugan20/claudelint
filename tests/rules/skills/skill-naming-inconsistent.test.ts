/**
 * Tests for skill-naming-inconsistent rule
 */

import { writeFile } from 'fs/promises';
import { join } from 'path';
import { setupTestDir } from '../../helpers/test-utils';
import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/skills/skill-naming-inconsistent';

const ruleTester = new ClaudeLintRuleTester();

describe('skill-naming-inconsistent', () => {
  const { getTestDir } = setupTestDir();

  it('detects mixed conventions at the sample threshold', async () => {
    const filePath = join(getTestDir(), 'SKILL.md');
    await writeFile(join(getTestDir(), 'start-local.sh'), '');
    await writeFile(join(getTestDir(), 'stop_local.sh'), '');
    await ruleTester.run('skill-naming-inconsistent', rule, {
      valid: [{ filePath, content: '', options: { minFiles: 3 } }],
      invalid: [
        {
          filePath,
          content: '',
          options: { minFiles: 2 },
          errors: [{ message: 'Inconsistent naming: kebab-case (1), snake_case (1)' }],
        },
      ],
    });
  });

  it('should pass validation tests', async () => {
    await ruleTester.run('skill-naming-inconsistent', rule, {
      valid: [
        // Not a SKILL.md file
        {
          content: '---\nname: test\n---\n# Test',
          filePath: '/test/README.md',
        },

        // SKILL.md but directory read will fail (test ignores errors)
        {
          content: '---\nname: test\n---\n# Skill',
          filePath: '/nonexistent/SKILL.md',
        },
      ],

      invalid: [],
    });
  });
});
