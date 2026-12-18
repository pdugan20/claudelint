/**
 * Tests for plugin-portable-manifest-unknown-keys
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/plugin/plugin-portable-manifest-unknown-keys';

const ruleTester = new ClaudeLintRuleTester();
const V100 = 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json';
const V110 = 'https://agent-plugins.org/schemas/1.1.0/plugin.schema.json';
const json = (value: unknown) => JSON.stringify(value);

describe('plugin-portable-manifest-unknown-keys', () => {
  it('accepts defined keys, newer versions and other manifests', async () => {
    await ruleTester.run('plugin-portable-manifest-unknown-keys', rule, {
      valid: [
        {
          filePath: '/p/plugin.json',
          content: json({ $schema: V110, name: 'p', displayName: 'P', extensions: {} }),
        },
        {
          filePath: '/p/plugin.json',
          content: json({
            $schema: 'https://agent-plugins.org/schemas/2.0.0/plugin.schema.json',
            name: 'p',
            futureField: true,
          }),
        },
        { filePath: '/p/.codex-plugin/plugin.json', content: json({ $schema: V110, skills: 'x' }) },
        { filePath: '/p/plugin.json', content: json({ name: 'p', skills: './skills/' }) },
      ],
      invalid: [],
    });
  });

  it('reports each unknown key and notes the version that added it', async () => {
    await ruleTester.run('plugin-portable-manifest-unknown-keys', rule, {
      valid: [],
      invalid: [
        {
          filePath: '/p/plugin.json',
          content: json({ $schema: V110, name: 'p', interface: {}, skills: './skills/' }),
          errors: [
            { message: 'Unknown top-level key "interface" for Agent Plugins 1.1.0' },
            { message: 'Unknown top-level key "skills"' },
          ],
        },
        {
          filePath: '/p/plugin.json',
          content: json({ $schema: V100, name: 'p', displayName: 'P' }),
          errors: [{ message: 'It was added in Agent Plugins 1.1.0' }],
        },
      ],
    });
  });
});
