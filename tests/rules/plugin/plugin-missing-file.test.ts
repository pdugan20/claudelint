/**
 * Tests for plugin-missing-file rule
 */

import { mkdir } from 'fs/promises';
import { join } from 'path';
import { setupTestDir } from '../../helpers/test-utils';
import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/plugin/plugin-missing-file';

const ruleTester = new ClaudeLintRuleTester();

describe('plugin-missing-file', () => {
  const { getTestDir } = setupTestDir();

  it('resolves component paths from the plugin root', async () => {
    const filePath = join(getTestDir(), '.claude-plugin', 'plugin.json');
    await mkdir(join(getTestDir(), 'skills'));
    await ruleTester.run('plugin-missing-file', rule, {
      valid: [{ filePath, content: JSON.stringify({ skills: './skills' }) }],
      invalid: [
        {
          filePath,
          content: JSON.stringify({ skills: ['./skills', './missing'] }),
          errors: [{ message: 'Referenced skill path not found: ./missing' }],
        },
      ],
    });
  });

  it('should pass validation tests', async () => {
    await ruleTester.run('plugin-missing-file', rule, {
      valid: [
        // No skills/agents/hooks/commands/mcpServers
        {
          content: JSON.stringify({
            name: 'my-plugin',
            version: '1.0.0',
          }),
          filePath: '/test/plugin.json',
        },

        // Empty arrays
        {
          content: JSON.stringify({
            name: 'my-plugin',
            version: '1.0.0',
            skills: [],
            agents: [],
            hooks: [],
            commands: [],
          }),
          filePath: '/test/plugin.json',
        },

        // Not a plugin.json file
        {
          content: JSON.stringify({
            skills: ['test-skill'],
          }),
          filePath: '/test/config.json',
        },
      ],

      invalid: [],
    });
  });
});
