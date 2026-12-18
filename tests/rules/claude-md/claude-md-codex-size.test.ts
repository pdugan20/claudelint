/**
 * Tests for claude-md-codex-size rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/claude-md/claude-md-codex-size';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const ruleTester = new ClaudeLintRuleTester();

describe('claude-md-codex-size', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'claudelint-codex-size-'));
    mkdirSync(join(root, '.git'));
    mkdirSync(join(root, 'packages', 'api'), { recursive: true });
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('does nothing unless Codex is a target', async () => {
    await ruleTester.run('claude-md-codex-size', rule, {
      valid: [
        { content: 'x'.repeat(40000), filePath: join(root, 'AGENTS.md') },
        {
          content: 'x'.repeat(40000),
          filePath: join(root, 'AGENTS.md'),
          targets: ['claude-code'],
        },
      ],
      invalid: [],
    });
  });

  it('reports a single file over the limit', async () => {
    await ruleTester.run('claude-md-codex-size', rule, {
      valid: [
        { content: 'x'.repeat(32768), filePath: join(root, 'AGENTS.md'), targets: ['codex'] },
      ],
      invalid: [
        {
          content: 'x'.repeat(32769),
          filePath: join(root, 'AGENTS.md'),
          targets: ['codex'],
          errors: [{ message: 'File has 32769 bytes; Codex reads up to 32768' }],
        },
      ],
    });
  });

  it('adds the instruction files above, up to the project root', async () => {
    writeFileSync(join(root, 'AGENTS.md'), 'x'.repeat(20000));
    writeFileSync(join(root, 'packages', 'AGENTS.md'), 'x'.repeat(5000));
    const apiFile = join(root, 'packages', 'api', 'AGENTS.md');

    await ruleTester.run('claude-md-codex-size', rule, {
      valid: [{ content: 'x'.repeat(7000), filePath: apiFile, targets: ['codex'] }],
      invalid: [
        {
          content: 'x'.repeat(8000),
          filePath: apiFile,
          targets: ['claude-code', 'codex'],
          errors: [{ message: 'Codex instructions reach 33000 bytes here' }],
        },
      ],
    });
  });

  it('counts the override instead of AGENTS.md in a folder above', async () => {
    writeFileSync(join(root, 'AGENTS.md'), 'x'.repeat(30000));
    writeFileSync(join(root, 'AGENTS.override.md'), 'x'.repeat(100));
    const apiFile = join(root, 'packages', 'api', 'AGENTS.md');

    await ruleTester.run('claude-md-codex-size', rule, {
      valid: [{ content: 'x'.repeat(10000), filePath: apiFile, targets: ['codex'] }],
      invalid: [],
    });
  });

  it('honors a raised maxBytes and ignores other file names', async () => {
    await ruleTester.run('claude-md-codex-size', rule, {
      valid: [
        {
          content: 'x'.repeat(40000),
          filePath: join(root, 'AGENTS.md'),
          targets: ['codex'],
          options: { maxBytes: 65536 },
        },
        { content: 'x'.repeat(40000), filePath: join(root, 'CLAUDE.md'), targets: ['codex'] },
      ],
      invalid: [],
    });
  });

  it('skips an AGENTS.md that a non-empty override in the same folder replaces', async () => {
    writeFileSync(join(root, 'AGENTS.override.md'), 'x'.repeat(100));

    await ruleTester.run('claude-md-codex-size', rule, {
      valid: [
        { content: 'x'.repeat(40000), filePath: join(root, 'AGENTS.md'), targets: ['codex'] },
      ],
      invalid: [],
    });
  });

  it('checks a CLAUDE.md that symlinks to AGENTS.md', async () => {
    const content = 'x'.repeat(33000);
    writeFileSync(join(root, 'AGENTS.md'), content);
    symlinkSync(join(root, 'AGENTS.md'), join(root, 'CLAUDE.md'));

    await ruleTester.run('claude-md-codex-size', rule, {
      valid: [],
      invalid: [
        {
          content,
          filePath: join(root, 'CLAUDE.md'),
          targets: ['claude-code', 'codex'],
          errors: [{ message: 'File has 33000 bytes; Codex reads up to 32768' }],
        },
      ],
    });
  });

  it('skips files inside dot-folders, which Codex does not read', async () => {
    mkdirSync(join(root, '.claude'));

    await ruleTester.run('claude-md-codex-size', rule, {
      valid: [
        {
          content: 'x'.repeat(40000),
          filePath: join(root, '.claude', 'AGENTS.md'),
          targets: ['claude-code', 'codex'],
        },
      ],
      invalid: [],
    });
  });
});
