/**
 * Tests for skill-too-many-files rule
 */

import { writeFile } from 'fs/promises';
import { join } from 'path';
import { setupTestDir } from '../../helpers/test-utils';
import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/skills/skill-too-many-files';

const ruleTester = new ClaudeLintRuleTester();

describe('skill-too-many-files', () => {
  const { getTestDir } = setupTestDir();

  it('counts root scripts but excludes known files', async () => {
    const filePath = join(getTestDir(), 'SKILL.md');
    for (const name of ['README.md', 'start.sh', 'stop.sh'])
      await writeFile(join(getTestDir(), name), '');
    await ruleTester.run('skill-too-many-files', rule, {
      valid: [{ filePath, content: '', options: { maxFiles: 2 } }],
      invalid: [
        {
          filePath,
          content: '',
          options: { maxFiles: 1 },
          errors: [{ message: 'Too many root files (2/1)' }],
        },
      ],
    });
  });

  it('should pass validation tests', async () => {
    await ruleTester.run('skill-too-many-files', rule, {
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
