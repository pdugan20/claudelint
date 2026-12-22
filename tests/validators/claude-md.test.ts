import { syncBuiltinESMExports } from 'node:module';
import os from 'os';
import * as files from '../../src/utils/filesystem/files';
import * as markdown from '../../src/utils/formats/markdown';
import { ClaudeMdValidator } from '../../src/validators/claude-md';
import { ClaudeLintConfig } from '../../src/utils/config/types';
import { writeFile, mkdir, symlink, realpath } from 'fs/promises';
import { join } from 'path';
import { setupTestDir } from '../helpers/test-utils';

describe('ClaudeMdValidator', () => {
  const { getTestDir } = setupTestDir();

  it('reads and parses one shared document across discovery, rule checks and roots', async () => {
    const root = getTestDir();
    const shared = join(root, 'shared.md');
    await writeFile(shared, '@missing.md');
    await writeFile(join(root, 'CLAUDE.md'), '@shared.md');
    await writeFile(join(root, 'CLAUDE.local.md'), '# Second\n@shared.md');
    const read = vi.spyOn(files, 'readFileContent');
    const parse = vi.spyOn(markdown, 'extractImportsWithLineNumbers');
    try {
      const validator = new ClaudeMdValidator({ projectRoot: root });
      await validator.discoverFiles();
      const result = await validator.validate();
      expect(
        result.errors
          .filter((e) => e.ruleId === 'claude-md-import-missing')
          .map((e) => e.line)
          .sort()
      ).toEqual([1, 2]);
      expect(read.mock.calls.filter(([path]) => path === shared)).toHaveLength(1);
      expect(parse.mock.calls.filter(([s]) => s === '@missing.md')).toHaveLength(1);
      await writeFile(shared, '# Updated');
      expect((await new ClaudeMdValidator({ projectRoot: root }).validate()).errors).toEqual([]);
      expect(read.mock.calls.filter(([path]) => path === shared)).toHaveLength(2);
    } finally {
      read.mockRestore();
      parse.mockRestore();
    }
  });

  describe('Orchestration', () => {
    it('should validate valid CLAUDE.md file', async () => {
      const filePath = join(getTestDir(), 'CLAUDE.md');
      await writeFile(filePath, '# Project Instructions\n\nContent here.');

      const validator = new ClaudeMdValidator({ path: filePath });
      const result = await validator.validate();

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should validate CLAUDE.md with imports', async () => {
      const filePath = join(getTestDir(), 'CLAUDE.md');
      const importedFile = join(getTestDir(), 'imported.md');

      await writeFile(importedFile, '# Imported Content\n\nDetails here.');
      await writeFile(filePath, '# Main\n\nImport: @imported.md\n\nMore content here.');

      const validator = new ClaudeMdValidator({ path: filePath });
      const result = await validator.validate();

      expect(result.valid).toBe(true);
    });

    it('should handle missing CLAUDE.md files', async () => {
      const originalCwd = process.cwd();
      process.chdir(getTestDir());

      try {
        const validator = new ClaudeMdValidator();
        const result = await validator.validate();

        expect(result.valid).toBe(true);
        expect(result.errors).toHaveLength(0);
        expect(result.warnings).toHaveLength(0);
      } finally {
        process.chdir(originalCwd);
      }
    });

    it('should validate rules files with frontmatter', async () => {
      const rulesDir = join(getTestDir(), '.claude', 'rules');
      await mkdir(rulesDir, { recursive: true });

      const filePath = join(rulesDir, 'typescript.md');
      await writeFile(
        filePath,
        `---
paths:
  - "src/**/*.ts"
  - "!src/**/*.test.ts"
---

# TypeScript Rules

Content here.`
      );

      const validator = new ClaudeMdValidator({ path: filePath });
      const result = await validator.validate();

      expect(result.valid).toBe(true);
    });
  });

  describe('AGENTS.md discovery', () => {
    async function validateProject(
      config?: ClaudeLintConfig
    ): Promise<Awaited<ReturnType<ClaudeMdValidator['validate']>>> {
      const originalCwd = process.cwd();
      process.chdir(getTestDir());
      try {
        return await new ClaudeMdValidator({ config }).validate();
      } finally {
        process.chdir(originalCwd);
      }
    }

    const agentsMdErrors = (result: Awaited<ReturnType<ClaudeMdValidator['validate']>>) =>
      result.errors.filter((error) => error.file?.endsWith('AGENTS.md'));

    it.each([4, 5])('applies the four-hop reader limit to AGENTS.md at hop %i', async (hops) => {
      const root = getTestDir();
      await writeFile(join(root, 'CLAUDE.md'), '@a.md');
      await writeFile(join(root, 'a.md'), '@b.md');
      await writeFile(join(root, 'b.md'), '@c.md');
      await writeFile(join(root, 'c.md'), hops === 4 ? '@AGENTS.md' : '@d.md');
      await writeFile(join(root, 'd.md'), '@AGENTS.md');
      await writeFile(join(root, 'AGENTS.md'), '@missing.md');
      const result = await validateProject({ targets: ['claude-code', 'codex'] });
      expect(agentsMdErrors(result).map((e) => e.ruleId)).toEqual(
        hops === 4 ? ['claude-md-import-missing'] : []
      );
      expect(
        result.errors.filter((e) => e.ruleId === 'claude-md-import-depth-exceeded')
      ).toHaveLength(hops === 5 ? 1 : 0);
    });
    it.each([
      ['a', 'b', 2],
      ['b', 'a', 1],
    ] as const)('checks %s and %s with different ancestors', async (one, two, line) => {
      const root = getTestDir();
      const files = { a: '@d.md', b: '@c.md', c: '@a.md', d: '@c.md\n@e.md', e: '# End' };
      for (const [name, body] of Object.entries(files))
        await writeFile(join(root, name + '.md'), body);
      await writeFile(join(root, 'CLAUDE.md'), '@' + one + '.md\n@' + two + '.md');
      const result = await validateProject();
      expect(
        result.errors
          .filter((e) => e.ruleId === 'claude-md-import-depth-exceeded')
          .map((e) => e.line)
      ).toContain(line);
    });

    it('retains the other entry into a shared cycle after a selective disable', async () => {
      const root = getTestDir();
      await writeFile(
        join(root, 'CLAUDE.md'),
        '<!-- claudelint-disable-next-line claude-md-import-circular -->\n@a.md\n@b.md'
      );
      for (const name of ['a.md', 'b.md']) await writeFile(join(root, name), '@common.md');
      await writeFile(join(root, 'common.md'), '@CLAUDE.md');
      const result = await validateProject({ rules: { 'claude-md-import-circular': 'error' } });
      expect(result.errors.map((e) => e.line)).toEqual([3]);
    });

    it('follows imports in a rules folder when the target is not a standalone Markdown rule', async () => {
      const root = getTestDir();
      const folder = join(root, '.claude', 'rules');
      await mkdir(folder, { recursive: true });
      await writeFile(join(folder, 'guide.txt'), '@missing.md');
      await writeFile(join(folder, 'note.md'), '@guide.txt');
      const result = await new ClaudeMdValidator({ projectRoot: root }).validate();
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          ruleId: 'claude-md-import-missing',
          importLocation: { file: join(folder, 'guide.txt'), line: 1 },
        })
      );
    });

    it('reports a missing or unreadable file imported by a nested document', async () => {
      const root = getTestDir();
      await writeFile(join(root, 'CLAUDE.md'), '# Parent\n@child.md');
      await writeFile(join(root, 'child.md'), '# Nested\n\n@missing.md\n@folder.md');
      await mkdir(join(root, 'folder.md'));
      const result = await validateProject({ rules: { 'claude-md-import-read-failed': 'error' } });
      expect(result.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            line: 2,
            ruleId: 'claude-md-import-missing',
            importLocation: { file: expect.stringMatching(/child\.md$/), line: 3 },
          }),
          expect.objectContaining({
            line: 2,
            ruleId: 'claude-md-import-read-failed',
            importLocation: { file: expect.stringMatching(/child\.md$/), line: 4 },
          }),
        ])
      );
    });

    it('attaches a nested import cycle to the suppressible root line', async () => {
      const file = join(getTestDir(), 'CLAUDE.md');
      await writeFile(join(getTestDir(), 'child.md'), '# Nested\n\n\n@CLAUDE.md');
      await writeFile(file, '# Main\n@child.md');
      const config: ClaudeLintConfig = {
        rules: { 'claude-md-import-circular': 'error' },
        reportUnusedDisableDirectives: true,
      };
      const result = await validateProject(config);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          ruleId: 'claude-md-import-circular',
          line: 2,
          message: expect.stringContaining('child.md:4'),
        })
      );
      await writeFile(
        file,
        '<!-- claudelint-disable-next-line claude-md-import-circular -->\n@child.md'
      );
      const suppressed = await validateProject(config);
      expect(suppressed.errors).toEqual([]);
      expect(suppressed.warnings.some((w) => w.message.includes('Unused disable'))).toBe(false);
    });

    it('reports a symlink cycle in an imported document', async () => {
      const root = getTestDir();
      await writeFile(join(root, 'CLAUDE.md'), '# Root\n@chapter.md');
      await writeFile(join(root, 'chapter.md'), '# Chapter\n\n@loop.md');
      await symlink('loop.md', join(root, 'loop.md'));
      const result = await validateProject();
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          ruleId: 'claude-md-rules-circular-symlink',
          line: 2,
          importLocation: { file: expect.stringMatching(/chapter\.md$/), line: 3 },
        })
      );
    });

    it('distinguishes a cycle from a missing symlink target', async () => {
      const root = getTestDir();
      await writeFile(join(root, 'CLAUDE.md'), '@loop.md\n@broken.md');
      await symlink('loop.md', join(root, 'loop.md'));
      await symlink('missing.md', join(root, 'broken.md'));
      const { errors } = await validateProject({
        rules: { 'claude-md-rules-circular-symlink': 'error' },
      });
      expect(errors.map((e) => [e.ruleId, e.line]).sort()).toEqual([
        ['claude-md-import-missing', 2],
        ['claude-md-rules-circular-symlink', 1],
      ]);
    });
    it('resolves imports starting at the home directory for all readers', async () => {
      const root = await realpath(getTestDir());
      const home = vi.spyOn(os, 'homedir').mockReturnValue(root);
      syncBuiltinESMExports();
      try {
        await writeFile(join(root, 'CLAUDE.md'), '@~/AGENTS.md');
        await writeFile(join(root, 'AGENTS.md'), '@missing.md');
        const result = await validateProject();
        expect(result.errors.map((e) => [e.ruleId, e.file])).toEqual([
          ['claude-md-import-missing', join(root, 'AGENTS.md')],
        ]);
      } finally {
        home.mockRestore();
        syncBuiltinESMExports();
      }
    });

    it('validates AGENTS.md when the project has no CLAUDE.md', async () => {
      await writeFile(join(getTestDir(), 'AGENTS.md'), '# Agents\n\nSee @docs/missing.md\n');

      const result = await validateProject();

      expect(agentsMdErrors(result)).not.toHaveLength(0);
    });

    it('skips AGENTS.md when a CLAUDE.md makes Claude Code read it instead', async () => {
      await writeFile(join(getTestDir(), 'CLAUDE.md'), '# Project\n\nInstructions.\n');
      await writeFile(join(getTestDir(), 'AGENTS.md'), '# Agents\n\nSee @docs/missing.md\n');

      const result = await validateProject();

      expect(result.valid).toBe(true);
      expect(agentsMdErrors(result)).toHaveLength(0);
    });

    it('validates AGENTS.md beside a CLAUDE.md when configured to read both files', async () => {
      await writeFile(join(getTestDir(), 'CLAUDE.md'), '# Project\n\nInstructions.\n');
      await writeFile(join(getTestDir(), 'AGENTS.md'), '# Agents\n\nSee @docs/missing.md\n');

      const result = await validateProject({ instructionFiles: 'claude-md-and-agents-md' });

      expect(agentsMdErrors(result)).not.toHaveLength(0);
    });
    it('reports a CLAUDE.md symlinked to AGENTS.md once when reading both files', async () => {
      await writeFile(join(getTestDir(), 'AGENTS.md'), '# Agents\n\nSee @docs/missing.md\n');
      await symlink(join(getTestDir(), 'AGENTS.md'), join(getTestDir(), 'CLAUDE.md'));

      const result = await validateProject({ instructionFiles: 'claude-md-and-agents-md' });

      expect(result.errors.length).toBeGreaterThan(0);
      expect(agentsMdErrors(result)).toHaveLength(0);
    });

    it('validates AGENTS.md behind a CLAUDE.md shim when Codex is a target', async () => {
      await writeFile(join(getTestDir(), 'CLAUDE.md'), '# Project\n\nSee AGENTS.md.\n');
      await writeFile(
        join(getTestDir(), 'AGENTS.md'),
        '# Agents\n\nRun `scripts/missing.sh` first.\n'
      );

      const agentsMdRules = (result: Awaited<ReturnType<ClaudeMdValidator['validate']>>) =>
        [...result.errors, ...result.warnings]
          .filter((issue) => issue.file?.endsWith('AGENTS.md'))
          .map((issue) => issue.ruleId);

      expect(agentsMdRules(await validateProject())).toEqual([]);
      const withCodex = await validateProject({ targets: ['claude-code', 'codex'] });
      expect(agentsMdRules(withCodex)).toEqual(['claude-md-file-reference-invalid']);
    });

    it("skips Claude Code's import rules in an AGENTS.md only Codex reads", async () => {
      await writeFile(join(getTestDir(), 'CLAUDE.md'), '# Project\n\nInstructions.\n');
      await writeFile(join(getTestDir(), 'AGENTS.md'), '# Agents\n\nSee @docs/missing.md\n');

      const result = await validateProject({ targets: ['claude-code', 'codex'] });

      expect(result.errors.filter((error) => error.ruleId === 'claude-md-import-missing')).toEqual(
        []
      );
    });

    it('follows absolute instruction imports and excludes directories from validation', async () => {
      const root = getTestDir();
      await mkdir(join(root, 'example/AGENTS.md'), { recursive: true });
      await writeFile(join(root, 'AGENTS.md'), '@missing.md\n');
      await writeFile(
        join(root, 'CLAUDE.md'),
        '@./example/AGENTS.md\n@' + join(root, 'AGENTS.md') + '\n'
      );
      const result = await new ClaudeMdValidator({
        projectRoot: root,
        config: { rules: { 'claude-md-import-read-failed': 'error' } },
      }).validate();
      expect(result.errors).toContainEqual(
        expect.objectContaining({ ruleId: 'claude-md-import-read-failed', line: 1 })
      );
      expect(agentsMdErrors(result).map((e) => e.ruleId)).toEqual(['claude-md-import-missing']);
    });

    it('keeps an ignored importer in the reader graph without reporting its diagnostics', async () => {
      const root = getTestDir();
      await writeFile(join(root, 'CLAUDE.md'), '@./AGENTS.md\n@./missing-also.md\n');
      await writeFile(join(root, 'AGENTS.md'), '@missing.md\n');
      const result = await validateProject({ ignorePatterns: ['CLAUDE.md'] });
      expect(result.errors).toHaveLength(1);
      expect(agentsMdErrors(result).map((e) => e.ruleId)).toEqual(['claude-md-import-missing']);
    });

    it('discovers an imported AGENTS.md with only the default reader, including through an intermediate file', async () => {
      const root = getTestDir();
      await writeFile(join(root, 'CLAUDE.md'), '@via.md\n');
      await writeFile(join(root, 'via.md'), '@AGENTS.md\n');
      await writeFile(join(root, 'AGENTS.md'), '@./missing.md\n');
      const result = await validateProject();
      expect(agentsMdErrors(result).map((e) => e.ruleId)).toEqual(['claude-md-import-missing']);
      expect(agentsMdErrors(await validateProject({ targets: ['claude-code'] }))).toHaveLength(1);
      expect(agentsMdErrors(await validateProject({ ignorePatterns: ['AGENTS.md'] }))).toHaveLength(
        0
      );
      expect(agentsMdErrors(await validateProject({ targets: ['codex'] }))).toHaveLength(0);
    });

    it('keeps a changed imported instruction when its importer is unchanged', async () => {
      const root = getTestDir();
      const path = join(root, 'AGENTS.md');
      await writeFile(join(root, 'CLAUDE.md'), '@AGENTS.md\n');
      await writeFile(path, '@missing.md\n');
      const result = await new ClaudeMdValidator({
        projectRoot: root,
        changedFiles: [path],
      }).validate();
      expect(result.validatedFiles).toEqual([path]);
      expect(agentsMdErrors(result).map((e) => e.ruleId)).toEqual(['claude-md-import-missing']);
    });

    it("runs Claude Code's checks on an AGENTS.md that CLAUDE.md imports", async () => {
      await writeFile(join(getTestDir(), 'CLAUDE.md'), '# Project\n\n@AGENTS.md\n');
      await writeFile(join(getTestDir(), 'AGENTS.md'), '# Agents\n\nSee @docs/missing.md\n');

      const result = await validateProject({ targets: ['claude-code', 'codex'] });

      expect(
        result.errors
          .filter((error) => error.ruleId === 'claude-md-import-missing')
          .map((error) => error.file?.split('/').pop())
      ).toEqual(['AGENTS.md']);
    });

    it('resolves imports from the path Claude Code reads a symlinked CLAUDE.md through', async () => {
      await mkdir(join(getTestDir(), 'shared'), { recursive: true });
      await writeFile(join(getTestDir(), 'shared', 'instructions.md'), '# Project\n\n@AGENTS.md\n');
      await symlink(
        join(getTestDir(), 'shared', 'instructions.md'),
        join(getTestDir(), 'CLAUDE.md')
      );
      await writeFile(join(getTestDir(), 'AGENTS.md'), '# Agents\n\nSee @docs/missing.md\n');

      const result = await validateProject({ targets: ['claude-code', 'codex'] });

      expect(
        result.errors
          .filter((error) => error.ruleId === 'claude-md-import-missing')
          .map((error) => error.file?.split('/').pop())
      ).toEqual(['AGENTS.md']);
    });

    it("runs Claude Code's checks on a changed AGENTS.md that an unchanged CLAUDE.md links to", async () => {
      await writeFile(join(getTestDir(), 'AGENTS.md'), '# Agents\n\nSee @docs/missing.md\n');
      await symlink(join(getTestDir(), 'AGENTS.md'), join(getTestDir(), 'CLAUDE.md'));

      const originalCwd = process.cwd();
      process.chdir(getTestDir());
      try {
        const result = await new ClaudeMdValidator({
          config: { targets: ['claude-code', 'codex'] },
          changedFiles: ['AGENTS.md'],
        }).validate();
        expect(
          result.errors
            .filter((error) => error.ruleId === 'claude-md-import-missing')
            .map((error) => error.file?.split('/').pop())
        ).toEqual(['AGENTS.md']);
      } finally {
        process.chdir(originalCwd);
      }
    });

    it('checks the Codex size limit on a CLAUDE.md that AGENTS.md symlinks to', async () => {
      // Over Codex's 32 KiB, under Claude Code's 40,000-character limit.
      await writeFile(join(getTestDir(), 'CLAUDE.md'), '# Project\n\n' + 'x'.repeat(34000) + '\n');
      await symlink(join(getTestDir(), 'CLAUDE.md'), join(getTestDir(), 'AGENTS.md'));

      const result = await validateProject({ targets: ['claude-code', 'codex'] });

      expect(
        result.warnings
          .filter((warning) => warning.ruleId === 'claude-md-codex-size')
          .map((warning) => warning.file?.split('/').pop())
      ).toEqual(['CLAUDE.md']);
    });

    it('leaves CLAUDE.md files alone when Codex is the only target', async () => {
      await writeFile(join(getTestDir(), 'CLAUDE.md'), '# Project\n\nSee @docs/missing.md\n');
      await writeFile(join(getTestDir(), 'AGENTS.md'), '# Agents\n\nInstructions.\n');

      const claudeMdErrors = (result: Awaited<ReturnType<ClaudeMdValidator['validate']>>) =>
        result.errors.filter((error) => error.file?.endsWith('CLAUDE.md'));

      expect(claudeMdErrors(await validateProject())).not.toHaveLength(0);
      expect(claudeMdErrors(await validateProject({ targets: ['codex'] }))).toHaveLength(0);
    });
  });
});
