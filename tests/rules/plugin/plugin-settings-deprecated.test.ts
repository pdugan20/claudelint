/**
 * Tests for plugin-settings-deprecated rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/plugin/plugin-settings-deprecated';

const ruleTester = new ClaudeLintRuleTester();

const marketplace = (plugins: unknown[]) =>
  JSON.stringify({ name: 'market', owner: { name: 'Dev Team' }, plugins });

describe('plugin-settings-deprecated', () => {
  it('should pass validation tests', async () => {
    await ruleTester.run('plugin-settings-deprecated', rule, {
      valid: [
        // No settings key
        {
          content: JSON.stringify({ name: 'my-plugin', agents: './agents' }),
          filePath: '/test/.claude-plugin/plugin.json',
        },

        // LSP server settings are a different, documented field
        {
          content: JSON.stringify({
            name: 'my-plugin',
            lspServers: {
              ts: {
                command: 'server',
                extensionToLanguage: { '.ts': 'typescript' },
                settings: { strict: true },
              },
            },
          }),
          filePath: '/test/.claude-plugin/plugin.json',
        },

        // Marketplace entries without settings, and a top-level key that is not an entry
        {
          content: marketplace([{ name: 'my-plugin', source: './plugins/my-plugin' }]),
          filePath: '/test/.claude-plugin/marketplace.json',
        },

        // Not a plugin or marketplace manifest
        {
          content: JSON.stringify({ name: 'my-plugin', settings: { agent: 'reviewer' } }),
          filePath: '/test/package.json',
        },

        // Malformed JSON is reported by the schema
        {
          content: '{ "settings": ',
          filePath: '/test/.claude-plugin/plugin.json',
        },
      ],

      invalid: [
        // plugin.json
        {
          content: JSON.stringify({ name: 'my-plugin', settings: { agent: 'reviewer' } }),
          filePath: '/test/.claude-plugin/plugin.json',
          errors: [{ message: '"settings" is no longer documented for plugin.json' }],
        },

        // Marketplace entry, reported by index
        {
          content: marketplace([
            { name: 'first', source: './plugins/first' },
            { name: 'second', source: './plugins/second', settings: { agent: 'reviewer' } },
          ]),
          filePath: '/test/.claude-plugin/marketplace.json',
          errors: [{ message: 'plugins[1].settings is no longer documented for marketplace entries' }],
        },
      ],
    });
  });
});
