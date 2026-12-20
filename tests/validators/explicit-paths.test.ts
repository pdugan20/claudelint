import { mkdir, symlink, writeFile } from 'fs/promises';
import { dirname, join } from 'path';
import '../../src/validators';
import { ValidatorRegistry } from '../../src/utils/validators/factory';
import { setupTestDir } from '../helpers/test-utils';

const examples = [
  {
    id: 'claude-md',
    file: 'docs/CLAUDE.md',
    content: '# Check\n\n@missing.md\n',
  },
  {
    id: 'settings',
    file: '.claude/settings.json',
    content: '{}',
  },
  {
    id: 'mcp',
    file: '.mcp.json',
    content: '{"mcpServers":{}}',
  },
  {
    id: 'lsp',
    file: '.claude/lsp.json',
    content: '{}',
  },
  {
    id: 'hooks',
    file: 'hooks/hooks.json',
    content: '{"hooks":{}}',
  },
  {
    id: 'agents',
    file: '.claude/agents/review.md',
    content:
      '---\nname: review\ndescription: Reviews code for clarity and completeness.\n---\n\n# Agent\n',
  },
  {
    id: 'output-styles',
    file: '.claude/output-styles/brief.md',
    content:
      '---\nname: brief\ndescription: Write short and concise answers to all requests.\n---\n\n# Brief\n',
  },
  {
    id: 'skills',
    file: 'skills/demo/SKILL.md',
    content:
      '---\nname: demo\ndescription: Demonstrates an example of a skill in use.\n---\n\n# Demo\n',
  },
  {
    id: 'plugin',
    file: '.claude-plugin/plugin.json',
    content: '{"name":"demo","description":"Sample plugin.","version":"1.0.0"}',
  },
  {
    id: 'commands',
    file: '.claude/commands/sample.md',
    content: '# Sample\n',
  },
  {
    id: 'approvals',
    file: '.claude/approvals.yml',
    content:
      'version: 1\nrules:\n  - purpose: "Two people."\n    paths: ["**"]\n    verdict: { claude: comments, seats: 2 }\n',
  },
] as const;

describe('explicit validator paths', () => {
  const { getTestDir } = setupTestDir();

  it.each(examples)(
    'checks the same $id input from its project, directory and file',
    async ({ id, file, content }) => {
      const root = getTestDir();
      const absolute = join(root, file);
      await mkdir(dirname(absolute), { recursive: true });
      await writeFile(absolute, content);

      const expected = await ValidatorRegistry.create(id, { projectRoot: root }).validate();
      expect(expected.scanMetadata?.skipped).toBe(false);
      for (const path of [root, dirname(absolute), absolute]) {
        const result = await ValidatorRegistry.create(id, { projectRoot: root, path }).validate();
        expect(result.scanMetadata).toEqual(expected.scanMetadata);
        expect(result.errors).toEqual(expected.errors);
        expect(result.warnings).toEqual(expected.warnings);
      }
    }
  );

  it.each(examples)(
    'skips a missing $id input without scanning the rest of the project',
    async ({ id, file, content }) => {
      const root = getTestDir();
      const absolute = join(root, file);
      await mkdir(dirname(absolute), { recursive: true });
      await writeFile(absolute, content);
      const result = await ValidatorRegistry.create(id, {
        projectRoot: root,
        path: join(root, 'missing', file),
      }).validate();
      expect(result.scanMetadata).toMatchObject({ skipped: true, skipReason: 'path not found' });
      expect(result.errors).toEqual([]);
      expect(result.warnings).toEqual([]);
    }
  );

  it('finds a selected skill through an alias of the canonical directory', async () => {
    const root = getTestDir();
    const canonical = join(root, '.agents/skills/demo');
    const alias = join(root, '.claude/skills/demo');
    await mkdir(canonical, { recursive: true });
    await mkdir(dirname(alias), { recursive: true });
    await writeFile(join(canonical, 'SKILL.md'), '# Needs metadata\n');
    await symlink(canonical, alias, 'dir');
    const validator = ValidatorRegistry.create('skills', { projectRoot: root, path: alias });
    expect(await validator.discoverFiles()).toEqual([join(alias, 'SKILL.md')]);
  });

  it('keeps the reader of an imported document when selecting its directory', async () => {
    const root = getTestDir();
    const docs = join(root, 'docs');
    await mkdir(docs);
    await writeFile(join(root, 'CLAUDE.md'), '@docs/AGENTS.md\n');
    await writeFile(join(docs, 'AGENTS.md'), '@missing.md');
    const result = await ValidatorRegistry.create('claude-md', {
      projectRoot: root,
      path: docs,
    }).validate();
    expect(result.scanMetadata?.filesFound).toEqual([join(docs, 'AGENTS.md')]);
    expect(result.errors.map((e) => e.ruleId)).toContain('claude-md-import-missing');
  });

  it('limits a directory selection to its own subtree', async () => {
    const root = getTestDir();
    for (const folder of ['.claude/agents', 'agents']) {
      await mkdir(join(root, folder), { recursive: true });
      await writeFile(join(root, folder, 'dev.md'), '# Dev\n');
    }
    const result = await ValidatorRegistry.create('agents', {
      projectRoot: root,
      path: '.claude/agents',
    }).validate();
    expect(result.scanMetadata?.filesFound).toEqual([join(root, '.claude/agents/dev.md')]);
  });
});
