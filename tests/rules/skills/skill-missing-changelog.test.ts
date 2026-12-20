/**
 * Tests for skill-missing-changelog rule
 */

import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { setupTestDir } from '../../helpers/test-utils';
import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/skills/skill-missing-changelog';

const ruleTester = new ClaudeLintRuleTester();

describe('skill-missing-changelog', () => {
  const { getTestDir } = setupTestDir();

  it('requires a changelog in the specific skill directory', async () => {
    const root = getTestDir();
    await mkdir(join(root, 'child'));
    await writeFile(join(root, 'CHANGELOG.md'), '# Changes');
    await ruleTester.run('skill-missing-changelog', rule, {
      valid: [{ filePath: join(root, 'SKILL.md'), content: '' }],
      invalid: [
        {
          filePath: join(root, 'child', 'SKILL.md'),
          content: '',
          errors: [{ message: 'Skill directory lacks CHANGELOG.md' }],
        },
      ],
    });
  });

  it('should pass validation tests', async () => {
    await ruleTester.run('skill-missing-changelog', rule, {
      valid: [
        // Not a SKILL.md file
        {
          content: '---\nname: test\n---\n# Test',
          filePath: '/test/README.md',
        },
      ],

      invalid: [],
    });
  });
});
