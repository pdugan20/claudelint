/**
 * Tests for plugin-engines-invalid-range rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/plugin/plugin-engines-invalid-range';

const ruleTester = new ClaudeLintRuleTester();

const plugin = (engines: unknown) => JSON.stringify({ name: 'my-plugin', engines });
const marketplace = (plugins: unknown[]) =>
  JSON.stringify({ name: 'market', owner: { name: 'Dev Team' }, plugins });

describe('plugin-engines-invalid-range', () => {
  it('should pass validation tests', async () => {
    await ruleTester.run('plugin-engines-invalid-range', rule, {
      valid: [
        // Documented minimum version
        { content: plugin({ 'claude-code': '>=2.1.400' }), filePath: '/test/.claude-plugin/plugin.json' },

        // Caret, bounded, and alternative ranges
        { content: plugin({ 'claude-code': '^2.1' }), filePath: '/test/.claude-plugin/plugin.json' },
        {
          content: plugin({ 'claude-code': '>=2.1.0 <3.0.0 || 3.x' }),
          filePath: '/test/.claude-plugin/plugin.json',
        },

        // No engines, or engines without a claude-code key
        { content: JSON.stringify({ name: 'my-plugin' }), filePath: '/test/.claude-plugin/plugin.json' },
        { content: plugin({ node: '>=22' }), filePath: '/test/.claude-plugin/plugin.json' },

        // A non-string value is reported by the schema
        { content: plugin({ 'claude-code': 2 }), filePath: '/test/.claude-plugin/plugin.json' },

        // Marketplace entries with valid ranges
        {
          content: marketplace([
            { name: 'a', source: './a', engines: { 'claude-code': '~2.1.0' } },
            { name: 'b', source: './b' },
          ]),
          filePath: '/test/.claude-plugin/marketplace.json',
        },

        // Not a plugin or marketplace manifest
        { content: plugin({ 'claude-code': 'latest' }), filePath: '/test/package.json' },
      ],

      invalid: [
        // A version keyword
        {
          content: plugin({ 'claude-code': 'latest' }),
          filePath: '/test/.claude-plugin/plugin.json',
          errors: [{ message: 'engines["claude-code"] is not a version range: "latest"' }],
        },

        // Four-part version
        {
          content: plugin({ 'claude-code': '2.1.0.0' }),
          filePath: '/test/.claude-plugin/plugin.json',
          errors: [{ message: 'engines["claude-code"] is not a version range: "2.1.0.0"' }],
        },

        // Marketplace entry, reported by index
        {
          content: marketplace([
            { name: 'a', source: './a', engines: { 'claude-code': '>=2.1.0' } },
            { name: 'b', source: './b', engines: { 'claude-code': '=>2.1.0' } },
          ]),
          filePath: '/test/.claude-plugin/marketplace.json',
          errors: [{ message: 'plugins[1].engines["claude-code"] is not a version range: "=>2.1.0"' }],
        },
      ],
    });
  });
});
