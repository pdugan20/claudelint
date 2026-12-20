/**
 * Tests for plugin-marketplace-files-not-found rule
 */

import { mkdir } from 'fs/promises';
import { join } from 'path';
import { setupTestDir } from '../../helpers/test-utils';
import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/plugin/plugin-marketplace-files-not-found';

const ruleTester = new ClaudeLintRuleTester();

describe('plugin-marketplace-files-not-found', () => {
  const { getTestDir } = setupTestDir();

  it('distinguishes missing plugin directories from missing manifests', async () => {
    const filePath = join(getTestDir(), '.claude-plugin', 'marketplace.json');
    await mkdir(join(getTestDir(), 'present'));
    const content = JSON.stringify({
      name: 'local',
      owner: { name: 'Test' },
      plugins: [
        { name: 'absent', source: './absent' },
        { name: 'present', source: './present' },
      ],
    });
    await ruleTester.run('plugin-marketplace-files-not-found', rule, {
      valid: [],
      invalid: [
        {
          filePath,
          content,
          errors: [
            { message: 'source directory not found: ./absent' },
            { message: 'missing .claude-plugin/plugin.json in ./present' },
          ],
        },
      ],
    });
  });

  it('should skip non-marketplace.json files', async () => {
    await ruleTester.run('plugin-marketplace-files-not-found', rule, {
      valid: [
        {
          filePath: '/test/plugin.json',
          content: JSON.stringify({
            name: 'my-plugin',
            source: './plugins/missing',
          }),
        },
        {
          filePath: '/test/config.json',
          content: JSON.stringify({ plugins: [] }),
        },
      ],
      invalid: [],
    });
  });

  it('should handle invalid JSON gracefully', async () => {
    await ruleTester.run('plugin-marketplace-files-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude-plugin/marketplace.json',
          content: 'invalid json{',
        },
      ],
      invalid: [],
    });
  });

  it('should handle schema validation failures gracefully', async () => {
    await ruleTester.run('plugin-marketplace-files-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude-plugin/marketplace.json',
          content: JSON.stringify({
            // Missing required fields — schema validation fails, rule skips
            description: 'No name or owner',
          }),
        },
      ],
      invalid: [],
    });
  });

  it('should skip external source objects (github)', async () => {
    await ruleTester.run('plugin-marketplace-files-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude-plugin/marketplace.json',
          content: JSON.stringify({
            name: 'my-marketplace',
            owner: { name: 'Test' },
            plugins: [
              {
                name: 'external-plugin',
                source: { source: 'github', repo: 'owner/repo' },
              },
            ],
          }),
        },
      ],
      invalid: [],
    });
  });

  it('should skip external source objects (url)', async () => {
    await ruleTester.run('plugin-marketplace-files-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude-plugin/marketplace.json',
          content: JSON.stringify({
            name: 'my-marketplace',
            owner: { name: 'Test' },
            plugins: [
              {
                name: 'url-plugin',
                source: {
                  source: 'url',
                  url: 'https://gitlab.com/team/plugin.git',
                },
              },
            ],
          }),
        },
      ],
      invalid: [],
    });
  });

  it('should skip external source objects (npm)', async () => {
    await ruleTester.run('plugin-marketplace-files-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude-plugin/marketplace.json',
          content: JSON.stringify({
            name: 'my-marketplace',
            owner: { name: 'Test' },
            plugins: [
              {
                name: 'npm-plugin',
                source: { source: 'npm', package: '@scope/plugin' },
              },
            ],
          }),
        },
      ],
      invalid: [],
    });
  });

  it('should pass with empty plugins array', async () => {
    await ruleTester.run('plugin-marketplace-files-not-found', rule, {
      valid: [
        {
          filePath: '/test/.claude-plugin/marketplace.json',
          content: JSON.stringify({
            name: 'my-marketplace',
            owner: { name: 'Test' },
            plugins: [],
          }),
        },
      ],
      invalid: [],
    });
  });
});
