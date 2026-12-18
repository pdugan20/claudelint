/**
 * Tests for plugin-portable-manifest-invalid
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/plugin/plugin-portable-manifest-invalid';

const ruleTester = new ClaudeLintRuleTester();
const V100 = 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json';
const V110 = 'https://agent-plugins.org/schemas/1.1.0/plugin.schema.json';
const json = (value: unknown) => JSON.stringify(value, null, 2);

describe('plugin-portable-manifest-invalid', () => {
  it("accepts the specification's examples and ignores other manifests", async () => {
    await ruleTester.run('plugin-portable-manifest-invalid', rule, {
      valid: [
        { filePath: '/p/plugin.json', content: json({ $schema: V100, name: 'my-first-plugin' }) },
        {
          filePath: '/p/plugin.json',
          content: json({
            $schema: V110,
            name: 'my-plugin',
            version: '0.1.0',
            displayName: 'My Plugin',
            description: 'Bundle reusable skills and MCP servers.',
            author: { name: 'Your team', email: 'team@example.com', url: 'https://example.com' },
            homepage: 'https://example.com/plugins/my-plugin',
            repository: 'https://github.com/example/my-plugin',
            license: 'MIT',
            privacyPolicyUrl: 'https://example.com/privacy',
            termsOfServiceUrl: 'https://example.com/terms',
            keywords: ['research', 'crm'],
            extensions: { 'com.openai': { apps: './.app.json' } },
          }),
        },
        // Unknown keys are reported by plugin-portable-manifest-unknown-keys.
        { filePath: '/p/plugin.json', content: json({ $schema: V100, name: 'a.b', skills: 5 }) },
        // A newer version is checked against the latest known one.
        {
          filePath: '/p/plugin.json',
          content: json({
            $schema: 'https://agent-plugins.org/schemas/2.0.0/plugin.schema.json',
            name: 'my-plugin',
          }),
        },
        // Claude Code and Codex manifests are checked by other rules.
        { filePath: '/p/.claude-plugin/plugin.json', content: json({ $schema: V110, name: 'X' }) },
        { filePath: '/p/.codex-plugin/plugin.json', content: json({ $schema: V110, name: 'X' }) },
        { filePath: '/p/plugin.json', content: json({ name: 'Not Portable' }) },
      ],
      invalid: [],
    });
  });

  it('reports schema violations, one per problem', async () => {
    await ruleTester.run('plugin-portable-manifest-invalid', rule, {
      valid: [],
      invalid: [
        {
          filePath: '/p/plugin.json',
          content: json({ $schema: V110, name: 'My Plugin' }),
          errors: [{ message: 'name: Use lowercase letters' }],
        },
        {
          filePath: '/p/plugin.json',
          content: json({ $schema: V110, name: 'my--plugin' }),
          errors: [{ message: 'name:' }],
        },
        {
          filePath: '/p/plugin.json',
          content: json({ $schema: V110, name: 'x'.repeat(65) }),
          errors: [{ message: 'name:' }],
        },
        {
          filePath: '/p/plugin.json',
          content: json({ $schema: V110 }),
          errors: [{ message: 'name:' }],
        },
        {
          filePath: '/p/plugin.json',
          content: json({ $schema: V110, name: 'my-plugin', keywords: 'research, crm' }),
          errors: [{ message: 'keywords:' }],
        },
        {
          filePath: '/p/plugin.json',
          content: json({ $schema: V110, name: 'my-plugin', author: { name: 'A', team: 'B' } }),
          errors: [{ message: 'author:' }],
        },
        {
          filePath: '/p/plugin.json',
          content: json({ $schema: V110, name: 'my-plugin', extensions: { 'com.openai': true } }),
          errors: [{ message: 'extensions.com.openai:' }],
        },
        {
          filePath: '/p/plugin.json',
          content: json({
            $schema: 'https://agent-plugins.org/schemas/latest/plugin.schema.json',
            name: 'my-plugin',
          }),
          errors: [{ message: 'is not an Agent Plugins manifest schema identifier' }],
        },
        {
          filePath: '/p/plugin.json',
          content: json({
            $schema: 'https://agent-plugins.org/schemas/2.0.0/plugin.schema.json',
            name: 'My Plugin',
          }),
          errors: [{ message: 'name:' }],
        },
      ],
    });
  });
});
