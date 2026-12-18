/**
 * Tests for plugin-codex-manifest-invalid
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/plugin/plugin-codex-manifest-invalid';

const ruleTester = new ClaudeLintRuleTester();
const V110 = 'https://agent-plugins.org/schemas/1.1.0/plugin.schema.json';
const json = (value: unknown) => JSON.stringify(value);
const overlay = '/p/.codex-plugin/plugin.json';

describe('plugin-codex-manifest-invalid', () => {
  it('accepts the documented examples, undocumented fields and other manifests', async () => {
    await ruleTester.run('plugin-codex-manifest-invalid', rule, {
      valid: [
        {
          filePath: '/p/plugin.json',
          content: json({
            $schema: V110,
            name: 'my-plugin',
            extensions: {
              'com.openai': {
                apps: './.app.json',
                hooks: './hooks/hooks.json',
                onboardingSkill: './skills/setup/SKILL.md',
                interface: {
                  displayName: 'My Plugin',
                  capabilities: ['Read', 'Write'],
                  defaultPrompt: ['Use My Plugin to summarize new CRM notes.'],
                  composerIcon: './assets/icon.png',
                },
                review: { notes: 'Published plugins use fields the docs do not list.' },
              },
            },
          }),
        },
        {
          filePath: '/p/plugin.json',
          content: json({
            $schema: V110,
            name: 'repo-policy',
            extensions: { 'com.openai': { hooks: ['./hooks/session.json', './hooks/tools.json'] } },
          }),
        },
        {
          filePath: overlay,
          content: json({
            name: 'patrick-skills',
            version: '3.8.2',
            skills: './skills/',
            mcpServers: './.mcp.json',
            hooks: { hooks: { SessionStart: [] } },
            publicationPolicy: { visibility: 'public' },
            interface: { displayName: 'Patrick Skills', supportURL: 'https://example.com' },
          }),
        },
        { filePath: '/p/.claude-plugin/plugin.json', content: json({ skills: 5 }) },
        { filePath: '/p/plugin.json', content: json({ name: 'p', skills: 5 }) },
      ],
      invalid: [],
    });
  });

  it('reports invalid JSON and fields of the wrong type', async () => {
    await ruleTester.run('plugin-codex-manifest-invalid', rule, {
      valid: [],
      invalid: [
        { filePath: overlay, content: '{ "name": ', errors: [{ message: 'Invalid JSON' }] },
        { filePath: overlay, content: '[]', errors: [{ message: 'must be a JSON object' }] },
        { filePath: overlay, content: json({ skills: 5 }), errors: [{ message: 'skills:' }] },
        {
          filePath: overlay,
          content: json({ interface: { defaultPrompt: 'Use My Plugin.' } }),
          errors: [{ message: 'interface.defaultPrompt:' }],
        },
        {
          filePath: '/p/plugin.json',
          content: json({
            $schema: V110,
            name: 'p',
            extensions: { 'com.openai': { onboardingSkill: ['./skills/setup/SKILL.md'] } },
          }),
          errors: [{ message: 'extensions["com.openai"].onboardingSkill:' }],
        },
      ],
    });
  });
});
