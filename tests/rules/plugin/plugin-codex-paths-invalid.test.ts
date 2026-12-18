/**
 * Tests for plugin-codex-paths-invalid
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/plugin/plugin-codex-paths-invalid';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const ruleTester = new ClaudeLintRuleTester();
const V110 = 'https://agent-plugins.org/schemas/1.1.0/plugin.schema.json';
const json = (value: unknown) => JSON.stringify(value);

describe('plugin-codex-paths-invalid', () => {
  let root: string;
  let portable: string;
  let overlay: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'claudelint-codex-paths-'));
    for (const dir of ['.codex-plugin', 'skills/setup', 'hooks', 'assets']) {
      mkdirSync(join(root, dir), { recursive: true });
    }
    for (const file of [
      '.app.json',
      '.mcp.json',
      'skills/setup/SKILL.md',
      'hooks/session.json',
      'assets/icon.png',
      'assets/shot.png',
    ]) {
      writeFileSync(join(root, file), '');
    }
    portable = join(root, 'plugin.json');
    overlay = join(root, '.codex-plugin', 'plugin.json');
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  const openai = (settings: Record<string, unknown>) =>
    json({ $schema: V110, name: 'p', extensions: { 'com.openai': settings } });

  it('accepts existing ./ paths from the plugin root, URLs and inline hooks', async () => {
    await ruleTester.run('plugin-codex-paths-invalid', rule, {
      valid: [
        {
          filePath: portable,
          content: openai({
            apps: './.app.json',
            hooks: ['./hooks/session.json', { hooks: {} }],
            onboardingSkill: './skills/setup/SKILL.md',
            interface: {
              composerIcon: './assets/icon.png',
              logo: 'https://example.com/logo.png',
              screenshots: ['./assets/shot.png'],
            },
          }),
        },
        {
          filePath: overlay,
          content: json({
            name: 'p',
            skills: './skills/',
            mcpServers: './.mcp.json',
            apps: './.app.json',
            hooks: './hooks/session.json',
          }),
        },
        // Wrong types are reported by plugin-codex-manifest-invalid.
        { filePath: overlay, content: json({ skills: 5, hooks: [5] }) },
        { filePath: join(root, '.claude-plugin', 'plugin.json'), content: json({ skills: 'x' }) },
      ],
      invalid: [],
    });
  });

  it('reports paths without ./, outside the plugin root and missing', async () => {
    await ruleTester.run('plugin-codex-paths-invalid', rule, {
      valid: [],
      invalid: [
        {
          filePath: overlay,
          content: json({ skills: 'skills/' }),
          errors: [{ message: 'skills must start with ./ (found "skills/")' }],
        },
        {
          filePath: overlay,
          content: json({ apps: './../.app.json' }),
          errors: [{ message: 'apps points outside the plugin root' }],
        },
        {
          filePath: portable,
          content: openai({ hooks: ['./hooks/session.json', './hooks/tools.json'] }),
          errors: [
            {
              message:
                'extensions["com.openai"].hooks[1] points to a missing path: ./hooks/tools.json',
            },
          ],
        },
        {
          filePath: portable,
          content: openai({ interface: { logo: './assets/logo.png', screenshots: ['shot.png'] } }),
          errors: [
            { message: 'extensions["com.openai"].interface.logo points to a missing path' },
            { message: 'extensions["com.openai"].interface.screenshots[0] must start with ./' },
          ],
        },
      ],
    });
  });

  it('reports a symlink that leads outside the plugin root', async () => {
    const outside = mkdtempSync(join(tmpdir(), 'claudelint-codex-outside-'));
    try {
      writeFileSync(join(outside, 'shared-hooks.json'), '{}');
      symlinkSync(join(outside, 'shared-hooks.json'), join(root, 'hooks.json'));
      symlinkSync(join(root, 'hooks', 'session.json'), join(root, 'inside.json'));
      await ruleTester.run('plugin-codex-paths-invalid', rule, {
        valid: [{ filePath: overlay, content: json({ hooks: './inside.json' }) }],
        invalid: [
          {
            filePath: overlay,
            content: json({ hooks: './hooks.json' }),
            errors: [{ message: 'hooks resolves outside the plugin root: ./hooks.json' }],
          },
        ],
      });
    } finally {
      rmSync(outside, { recursive: true, force: true });
    }
  });
});
