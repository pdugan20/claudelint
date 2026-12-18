/**
 * Tests for plugin-manifest-mismatch
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/plugin/plugin-manifest-mismatch';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const ruleTester = new ClaudeLintRuleTester();
const SCHEMA = 'https://agent-plugins.org/schemas/1.1.0/plugin.schema.json';

describe('plugin-manifest-mismatch', () => {
  let root: string;
  let portable: string;
  let claude: string;
  let codex: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'claudelint-manifest-mismatch-'));
    mkdirSync(join(root, '.claude-plugin'));
    mkdirSync(join(root, '.codex-plugin'));
    portable = join(root, 'plugin.json');
    claude = join(root, '.claude-plugin', 'plugin.json');
    codex = join(root, '.codex-plugin', 'plugin.json');
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  const write = (path: string, manifest: Record<string, unknown>) => {
    const content = JSON.stringify(manifest);
    writeFileSync(path, content);
    return content;
  };

  it('accepts matching manifests, missing fields and a lone manifest', async () => {
    const shared = { name: 'notes', version: '1.2.0', description: 'Notes' };
    const content = write(portable, { $schema: SCHEMA, ...shared });
    write(claude, shared);
    write(codex, { name: 'notes', skills: './skills/' });
    await ruleTester.run('plugin-manifest-mismatch', rule, {
      valid: [
        { filePath: portable, content },
        // A manifest that leaves version out isn't compared on it.
        { filePath: codex, content: JSON.stringify({ name: 'notes', skills: './skills/' }) },
      ],
      invalid: [],
    });
  });

  it('ignores a root plugin.json that is not a portable manifest', async () => {
    write(portable, { name: 'other', version: '9.9.9' });
    const content = write(claude, { name: 'notes', version: '1.0.0' });
    await ruleTester.run('plugin-manifest-mismatch', rule, {
      valid: [{ filePath: claude, content }],
      invalid: [],
    });
  });

  it('reports each differing field on each manifest, naming every file', async () => {
    const content = write(portable, { $schema: SCHEMA, name: 'notes', version: '1.2.0' });
    // Descriptions worded for each agent are fine.
    write(claude, { name: 'notes', version: '1.2.0', description: 'Notes for Claude Code' });
    const codexContent = write(codex, {
      name: 'notes-app',
      version: '1.1.0',
      description: 'Notes for Codex',
    });
    await ruleTester.run('plugin-manifest-mismatch', rule, {
      valid: [],
      invalid: [
        {
          filePath: portable,
          content,
          errors: [
            {
              message:
                'name differs across manifests: plugin.json has "notes", .claude-plugin/plugin.json has "notes", .codex-plugin/plugin.json has "notes-app"',
            },
            {
              message:
                'version differs across manifests: plugin.json has "1.2.0", .claude-plugin/plugin.json has "1.2.0", .codex-plugin/plugin.json has "1.1.0"',
            },
          ],
        },
        // Linting only the Codex manifest still finds the mismatch.
        {
          filePath: codex,
          content: codexContent,
          errors: [{ message: 'name differs across manifests' }, { message: 'version differs' }],
        },
      ],
    });
  });
});
