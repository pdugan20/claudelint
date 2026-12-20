/**
 * Tests for plugin-components-wrong-location rule
 */

import { mkdir } from 'fs/promises';
import { join } from 'path';
import { setupTestDir } from '../../helpers/test-utils';
import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/plugin/plugin-components-wrong-location';

const ruleTester = new ClaudeLintRuleTester();

describe('plugin-components-wrong-location', () => {
  const { getTestDir } = setupTestDir();

  it('finds components alongside a nested manifest or below a root manifest', async () => {
    const root = getTestDir();
    const manifest = join(root, '.claude-plugin');
    await mkdir(join(root, 'skills'));
    const filePath = join(manifest, 'plugin.json');
    await ruleTester.run('plugin-components-wrong-location', rule, {
      valid: [{ filePath, content: '{}' }],
      invalid: [],
    });
    await mkdir(join(manifest, 'skills'), { recursive: true });
    const errors = [{ message: 'skills directory belongs at the plugin root' }];
    await ruleTester.run('plugin-components-wrong-location', rule, {
      valid: [],
      invalid: [
        { filePath: join(root, 'plugin.json'), content: '{}', errors },
        { filePath: join(manifest, 'plugin.json'), content: '{}', errors },
      ],
    });
  });

  it('should pass when no components in .claude-plugin/', async () => {
    await ruleTester.run('plugin-components-wrong-location', rule, {
      valid: [
        {
          filePath: '/test/plugin.json',
          content: JSON.stringify({
            name: 'my-plugin',
            version: '1.0.0',
            description: 'A test plugin',
          }),
        },
      ],
      invalid: [],
    });
  });
});
