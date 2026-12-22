/**
 * Tests for recursive file discovery in monorepo-style layouts.
 *
 * Verifies that all find* functions in files.ts discover files
 * in the expected locations.
 */

import { writeFile, mkdir, symlink } from 'fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import os from 'os';
import { findAllFormattableFiles } from '../../src/cli/utils/format-files';
import { basename, join } from 'path';
import { setupTestDir } from '../helpers/test-utils';
import {
  findAgentsMdFiles,
  findClaudeMdFiles,
  withoutDuplicateAgentsMd,
  findSkillDirectories,
  findAgentFiles,
  findOutputStyleFiles,
  findSettingsFiles,
  findHooksFiles,
  findMcpFiles,
  findLspFiles,
  findPluginManifests,
  findApprovalsFiles,
} from '../../src/utils/filesystem/files';

describe('Recursive File Discovery', () => {
  const { getTestDir } = setupTestDir();

  describe('findClaudeMdFiles', () => {
    it('should find CLAUDE.md at root', async () => {
      await writeFile(join(getTestDir(), 'CLAUDE.md'), '# Root');

      const files = await findClaudeMdFiles(getTestDir());
      expect(files).toHaveLength(1);
      expect(files[0]).toContain('CLAUDE.md');
    });

    it('should find CLAUDE.md in subdirectories', async () => {
      await writeFile(join(getTestDir(), 'CLAUDE.md'), '# Root');
      await mkdir(join(getTestDir(), 'src'), { recursive: true });
      await writeFile(join(getTestDir(), 'src', 'CLAUDE.md'), '# Src');
      await mkdir(join(getTestDir(), 'website'), { recursive: true });
      await writeFile(join(getTestDir(), 'website', 'CLAUDE.md'), '# Website');

      const files = await findClaudeMdFiles(getTestDir());
      expect(files).toHaveLength(3);

      const names = files.map((f) => f.replace(getTestDir() + '/', ''));
      expect(names).toContain('CLAUDE.md');
      expect(names).toContain('src/CLAUDE.md');
      expect(names).toContain('website/CLAUDE.md');
    });

    it('should find CLAUDE.md in deeply nested monorepo packages', async () => {
      const pkgDir = join(getTestDir(), 'packages', 'api');
      await mkdir(pkgDir, { recursive: true });
      await writeFile(join(pkgDir, 'CLAUDE.md'), '# API Package');

      const files = await findClaudeMdFiles(getTestDir());
      expect(files).toHaveLength(1);
      expect(files[0]).toContain('packages/api/CLAUDE.md');
    });

    it('should find CLAUDE.local.md in subdirectories', async () => {
      await writeFile(join(getTestDir(), 'CLAUDE.local.md'), '# Local root');
      const pkgDir = join(getTestDir(), 'packages', 'web');
      await mkdir(pkgDir, { recursive: true });
      await writeFile(join(pkgDir, 'CLAUDE.local.md'), '# Local web');

      const files = await findClaudeMdFiles(getTestDir());
      const localFiles = files.filter((f) => f.includes('CLAUDE.local.md'));
      expect(localFiles).toHaveLength(2);
    });

    it('should find .claude/rules/*.md files', async () => {
      const rulesDir = join(getTestDir(), '.claude', 'rules');
      await mkdir(rulesDir, { recursive: true });
      await writeFile(join(rulesDir, 'security.md'), '---\npaths: ["src/**"]\n---\n# Security');

      const files = await findClaudeMdFiles(getTestDir());
      expect(files).toHaveLength(1);
      expect(files[0]).toContain('.claude/rules/security.md');
    });

    it('should find .claude/CLAUDE.md alternate location', async () => {
      const claudeDir = join(getTestDir(), '.claude');
      await mkdir(claudeDir, { recursive: true });
      await writeFile(join(claudeDir, 'CLAUDE.md'), '# Alternate');

      const files = await findClaudeMdFiles(getTestDir());
      expect(files).toHaveLength(1);
      expect(files[0]).toContain('.claude/CLAUDE.md');
    });

    it('should deduplicate results', async () => {
      // CLAUDE.md at root could match multiple patterns; verify no duplicates
      await writeFile(join(getTestDir(), 'CLAUDE.md'), '# Root');

      const files = await findClaudeMdFiles(getTestDir());
      expect(files).toHaveLength(1);
    });

    it('should exclude node_modules', async () => {
      const nmDir = join(getTestDir(), 'node_modules', 'some-pkg');
      await mkdir(nmDir, { recursive: true });
      await writeFile(join(nmDir, 'CLAUDE.md'), '# Should be ignored');

      const files = await findClaudeMdFiles(getTestDir());
      expect(files).toHaveLength(0);
    });
  });

  describe('findAgentsMdFiles', () => {
    const relativeNames = (files: string[]) =>
      files.map((file) => file.replace(getTestDir() + '/', '')).sort();

    async function writeTree(paths: string[]): Promise<void> {
      for (const path of paths) {
        await mkdir(join(getTestDir(), path, '..'), { recursive: true });
        await writeFile(join(getTestDir(), path), '# Instructions');
      }
    }

    it('finds root, .claude, and subdirectory AGENTS.md files when no CLAUDE.md exists', async () => {
      await writeTree(['AGENTS.md', '.claude/AGENTS.md', 'packages/api/AGENTS.md']);

      const files = await findAgentsMdFiles(getTestDir());
      expect(relativeNames(files)).toEqual([
        '.claude/AGENTS.md',
        'AGENTS.md',
        'packages/api/AGENTS.md',
      ]);
    });

    it.each(['CLAUDE.md', '.claude/CLAUDE.md', 'CLAUDE.local.md'])(
      'finds nothing when the project root has %s',
      async (claudeFile) => {
        await writeTree([claudeFile, 'AGENTS.md', 'packages/api/AGENTS.md']);

        expect(await findAgentsMdFiles(getTestDir())).toEqual([]);
      }
    );

    it('finds nothing when a directory above the project root has a CLAUDE.md', async () => {
      await writeTree(['CLAUDE.md', 'project/AGENTS.md']);

      expect(await findAgentsMdFiles(join(getTestDir(), 'project'))).toEqual([]);
    });

    it("ignores the user's own ~/.claude/CLAUDE.md", async () => {
      const homedir = vi.spyOn(os, 'homedir').mockReturnValue(getTestDir());
      syncBuiltinESMExports();
      try {
        await writeTree(['.claude/CLAUDE.md', 'project/AGENTS.md']);

        const files = await findAgentsMdFiles(join(getTestDir(), 'project'));
        expect(files.map((file) => basename(file))).toEqual(['AGENTS.md']);
      } finally {
        homedir.mockRestore();
        syncBuiltinESMExports();
      }
    });

    it('skips a subdirectory AGENTS.md when that subdirectory has its own CLAUDE.md', async () => {
      await writeTree(['AGENTS.md', 'web/CLAUDE.local.md', 'web/AGENTS.md', 'api/AGENTS.md']);

      const files = await findAgentsMdFiles(getTestDir());
      expect(relativeNames(files)).toEqual(['AGENTS.md', 'api/AGENTS.md']);
    });

    it('skips .agents/ directories and subdirectory .claude/AGENTS.md files', async () => {
      await writeTree(['AGENTS.md', '.agents/skills/AGENTS.md', 'api/.claude/AGENTS.md']);

      const files = await findAgentsMdFiles(getTestDir());
      expect(relativeNames(files)).toEqual(['AGENTS.md']);
    });

    it('matches the AGENTS.md filename exactly', async () => {
      await writeTree(['AGENTS.md', 'docs/agents.md']);

      const files = await findAgentsMdFiles(getTestDir());
      expect(relativeNames(files)).toEqual(['AGENTS.md']);
    });
    it('finds every AGENTS.md when configured to read both files', async () => {
      await writeTree([
        'CLAUDE.md',
        'AGENTS.md',
        'web/CLAUDE.local.md',
        'web/AGENTS.md',
        '.agents/skills/AGENTS.md',
      ]);

      const files = await findAgentsMdFiles(getTestDir(), 'claude-md-and-agents-md');
      expect(relativeNames(files)).toEqual(['AGENTS.md', 'web/AGENTS.md']);
    });

    describe('with Codex as a target', () => {
      it('finds AGENTS.md files Codex reads even when a CLAUDE.md shim exists', async () => {
        await writeTree(['CLAUDE.md', 'AGENTS.md', 'packages/api/AGENTS.md']);

        expect(await findAgentsMdFiles(getTestDir())).toEqual([]);
        const files = await findAgentsMdFiles(getTestDir(), undefined, ['codex']);
        expect(relativeNames(files)).toEqual(['AGENTS.md', 'packages/api/AGENTS.md']);
      });

      it('reads AGENTS.override.md in place of AGENTS.md in the same folder', async () => {
        await writeTree(['AGENTS.md', 'AGENTS.override.md', 'web/AGENTS.md']);

        const files = await findAgentsMdFiles(getTestDir(), undefined, ['codex']);
        expect(relativeNames(files)).toEqual(['AGENTS.override.md', 'web/AGENTS.md']);
      });

      it('skips an empty override and files inside dot-folders', async () => {
        await writeTree(['AGENTS.md', '.claude/AGENTS.md', '.agents/skills/x/AGENTS.md']);
        await writeFile(join(getTestDir(), 'AGENTS.override.md'), '');

        const files = await findAgentsMdFiles(getTestDir(), undefined, ['codex']);
        expect(relativeNames(files)).toEqual(['AGENTS.md']);
      });

      it('combines Claude Code and Codex files without duplicates', async () => {
        await writeTree(['AGENTS.md', '.claude/AGENTS.md', 'web/AGENTS.override.md']);

        const files = await findAgentsMdFiles(getTestDir(), undefined, ['claude-code', 'codex']);
        expect(relativeNames(files)).toEqual([
          '.claude/AGENTS.md',
          'AGENTS.md',
          'web/AGENTS.override.md',
        ]);
      });

      it('formats only Codex instruction files when Codex is the only target', async () => {
        await writeTree(['CLAUDE.md', 'AGENTS.md', '.claude/rules/api.md']);

        const { markdown } = await findAllFormattableFiles(getTestDir(), { targets: ['codex'] });
        expect(relativeNames(markdown)).toEqual(['AGENTS.md']);
      });

      it('respects .claudelintignore for the file Codex reads', async () => {
        await writeTree(['web/AGENTS.md', 'web/AGENTS.override.md', 'api/AGENTS.md']);
        await writeFile(join(getTestDir(), '.claudelintignore'), 'web/AGENTS.override.md\n');

        const files = await findAgentsMdFiles(getTestDir(), undefined, ['codex']);
        expect(relativeNames(files)).toEqual(['api/AGENTS.md']);
      });
    });
  });

  describe('withoutDuplicateAgentsMd', () => {
    it('drops an AGENTS.md that a CLAUDE.md in the list symlinks to', async () => {
      await writeFile(join(getTestDir(), 'AGENTS.md'), '# Instructions');
      await symlink(join(getTestDir(), 'AGENTS.md'), join(getTestDir(), 'CLAUDE.md'));
      const claudeMd = join(getTestDir(), 'CLAUDE.md');
      const agentsMd = join(getTestDir(), 'AGENTS.md');

      expect(await withoutDuplicateAgentsMd([claudeMd, agentsMd])).toEqual([claudeMd]);
    });

    it('keeps the AGENTS.md when the CLAUDE.md symlinked to it is not in the list', async () => {
      await writeFile(join(getTestDir(), 'AGENTS.md'), '# Instructions');
      await symlink(join(getTestDir(), 'AGENTS.md'), join(getTestDir(), 'CLAUDE.md'));
      const agentsMd = join(getTestDir(), 'AGENTS.md');

      expect(await withoutDuplicateAgentsMd([agentsMd])).toEqual([agentsMd]);
    });

    it('keeps an AGENTS.md with its own content', async () => {
      await writeFile(join(getTestDir(), 'CLAUDE.md'), '# Claude');
      await writeFile(join(getTestDir(), 'AGENTS.md'), '# Agents');
      const files = [join(getTestDir(), 'CLAUDE.md'), join(getTestDir(), 'AGENTS.md')];

      expect(await withoutDuplicateAgentsMd(files)).toEqual(files);
    });
  });

  describe('findSkillDirectories', () => {
    it('should find skills at root .claude/skills/', async () => {
      const skillDir = join(getTestDir(), '.claude', 'skills', 'test-skill');
      await mkdir(skillDir, { recursive: true });
      await writeFile(join(skillDir, 'SKILL.md'), '---\nname: test-skill\n---\n# Test');

      const dirs = await findSkillDirectories(getTestDir());
      expect(dirs).toHaveLength(1);
      expect(dirs[0]).toBe(skillDir);
    });

    it('should find skills in nested monorepo package .claude/skills/', async () => {
      // Root skill
      const rootSkill = join(getTestDir(), '.claude', 'skills', 'root-skill');
      await mkdir(rootSkill, { recursive: true });
      await writeFile(join(rootSkill, 'SKILL.md'), '---\nname: root-skill\n---\n# Root');

      // Nested package skill
      const pkgSkill = join(getTestDir(), 'packages', 'frontend', '.claude', 'skills', 'pkg-skill');
      await mkdir(pkgSkill, { recursive: true });
      await writeFile(join(pkgSkill, 'SKILL.md'), '---\nname: pkg-skill\n---\n# Pkg');

      const dirs = await findSkillDirectories(getTestDir());
      expect(dirs).toHaveLength(2);

      const names = dirs.map((dir) => basename(dir));
      expect(names).toContain('root-skill');
      expect(names).toContain('pkg-skill');
    });

    it('should find skills in plugin-level skills/ directory', async () => {
      const skillDir = join(getTestDir(), 'skills', 'my-skill');
      await mkdir(skillDir, { recursive: true });
      await writeFile(join(skillDir, 'SKILL.md'), '---\nname: my-skill\n---\n# Skill');

      const dirs = await findSkillDirectories(getTestDir());
      expect(dirs).toHaveLength(1);
      expect(dirs[0]).toBe(skillDir);
    });

    it('should exclude node_modules', async () => {
      const nmSkill = join(getTestDir(), 'node_modules', 'pkg', '.claude', 'skills', 'nm-skill');
      await mkdir(nmSkill, { recursive: true });
      await writeFile(join(nmSkill, 'SKILL.md'), '---\nname: nm-skill\n---\n# Ignored');

      const dirs = await findSkillDirectories(getTestDir());
      expect(dirs).toHaveLength(0);
    });

    it('should find skills in .agents/skills/', async () => {
      const skillDir = join(getTestDir(), '.agents', 'skills', 'shared-skill');
      await mkdir(skillDir, { recursive: true });
      await writeFile(join(skillDir, 'SKILL.md'), '---\nname: shared-skill\n---\n# Shared');

      const dirs = await findSkillDirectories(getTestDir());
      expect(dirs).toEqual([skillDir]);
    });

    it('should return a skill symlinked from .claude/skills once, at its real location', async () => {
      const realDir = join(getTestDir(), '.agents', 'skills', 'shared-skill');
      await mkdir(realDir, { recursive: true });
      await writeFile(join(realDir, 'SKILL.md'), '---\nname: shared-skill\n---\n# Shared');
      await mkdir(join(getTestDir(), '.claude', 'skills'), { recursive: true });
      await symlink(
        join('..', '..', '.agents', 'skills', 'shared-skill'),
        join(getTestDir(), '.claude', 'skills', 'shared-skill')
      );

      const dirs = await findSkillDirectories(getTestDir());
      expect(dirs).toEqual([realDir]);
    });

    it('should return a skill once when .claude/skills is a symlink to .agents/skills', async () => {
      const realDir = join(getTestDir(), '.agents', 'skills', 'shared-skill');
      await mkdir(realDir, { recursive: true });
      await writeFile(join(realDir, 'SKILL.md'), '---\nname: shared-skill\n---\n# Shared');
      await mkdir(join(getTestDir(), '.claude'), { recursive: true });
      await symlink(join('..', '.agents', 'skills'), join(getTestDir(), '.claude', 'skills'));

      const dirs = await findSkillDirectories(getTestDir());
      expect(dirs).toEqual([realDir]);
    });

    it('should keep the real .claude/skills path when .agents/skills links to it', async () => {
      const realDir = join(getTestDir(), '.claude', 'skills', 'shared-skill');
      await mkdir(realDir, { recursive: true });
      await writeFile(join(realDir, 'SKILL.md'), '---\nname: shared-skill\n---\n# Shared');
      await mkdir(join(getTestDir(), '.agents', 'skills'), { recursive: true });
      await symlink(
        join('..', '..', '.claude', 'skills', 'shared-skill'),
        join(getTestDir(), '.agents', 'skills', 'shared-skill')
      );

      const dirs = await findSkillDirectories(getTestDir());
      expect(dirs).toEqual([realDir]);
    });

    it('should treat an explicit path as a folder of skills or a single skill', async () => {
      const skillsRoot = join(getTestDir(), 'vendor-skills');
      const first = join(skillsRoot, 'first');
      const second = join(skillsRoot, 'second');
      await mkdir(first, { recursive: true });
      await mkdir(second, { recursive: true });
      await writeFile(join(first, 'SKILL.md'), '---\nname: first\n---\n# First');
      await writeFile(join(second, 'SKILL.md'), '---\nname: second\n---\n# Second');

      expect(await findSkillDirectories(skillsRoot)).toEqual([]);
      expect(await findSkillDirectories(skillsRoot, { explicitPath: true })).toEqual([
        first,
        second,
      ]);
      expect(await findSkillDirectories(first, { explicitPath: true })).toEqual([first]);
    });
  });

  describe('findAgentFiles', () => {
    it('should find agents at .claude/agents/', async () => {
      const agentsDir = join(getTestDir(), '.claude', 'agents');
      await mkdir(agentsDir, { recursive: true });
      await writeFile(join(agentsDir, 'reviewer.md'), '---\nname: reviewer\n---\n# Agent');

      const files = await findAgentFiles(getTestDir());
      expect(files).toHaveLength(1);
      expect(files[0]).toContain('reviewer.md');
    });

    it('should find agents at plugin-level agents/ directory', async () => {
      const agentsDir = join(getTestDir(), 'agents');
      await mkdir(agentsDir, { recursive: true });
      await writeFile(join(agentsDir, 'helper.md'), '---\nname: helper\n---\n# Agent');

      const files = await findAgentFiles(getTestDir());
      expect(files).toHaveLength(1);
      expect(files[0]).toContain('helper.md');
    });

    it('should exclude node_modules', async () => {
      const nmAgentsDir = join(getTestDir(), 'node_modules', 'pkg', '.claude', 'agents');
      await mkdir(nmAgentsDir, { recursive: true });
      await writeFile(join(nmAgentsDir, 'nm-agent.md'), '# Ignored');

      const files = await findAgentFiles(getTestDir());
      expect(files).toHaveLength(0);
    });
  });

  describe('findOutputStyleFiles', () => {
    it('should find flat output styles at .claude/output-styles/', async () => {
      const styleDir = join(getTestDir(), '.claude', 'output-styles');
      await mkdir(styleDir, { recursive: true });
      await writeFile(join(styleDir, 'concise.md'), '---\nname: concise\n---\n# Style');

      const files = await findOutputStyleFiles(getTestDir());
      expect(files).toHaveLength(1);
      expect(files[0]).toContain('output-styles/concise.md');
    });

    it('should find flat output styles shipped by a plugin', async () => {
      const styleDir = join(getTestDir(), 'output-styles');
      await mkdir(styleDir, { recursive: true });
      await writeFile(join(styleDir, 'verbose.md'), '---\nname: verbose\n---\n# Style');

      const files = await findOutputStyleFiles(getTestDir());
      expect(files).toHaveLength(1);
      expect(files[0]).toContain('output-styles/verbose.md');
    });

    it('should find output styles at .claude/output-styles/', async () => {
      const styleDir = join(getTestDir(), '.claude', 'output-styles', 'concise');
      await mkdir(styleDir, { recursive: true });
      await writeFile(join(styleDir, 'style.md'), '---\nname: concise\n---\n# Style');

      const files = await findOutputStyleFiles(getTestDir());
      expect(files).toHaveLength(1);
      expect(files[0]).toContain('concise/style.md');
    });

    it('should find output styles at plugin-level output-styles/', async () => {
      const styleDir = join(getTestDir(), 'output-styles', 'verbose');
      await mkdir(styleDir, { recursive: true });
      await writeFile(join(styleDir, 'style.md'), '---\nname: verbose\n---\n# Style');

      const files = await findOutputStyleFiles(getTestDir());
      expect(files).toHaveLength(1);
      expect(files[0]).toContain('verbose/style.md');
    });
  });

  describe('findSettingsFiles', () => {
    it('should find settings.json', async () => {
      const claudeDir = join(getTestDir(), '.claude');
      await mkdir(claudeDir, { recursive: true });
      await writeFile(join(claudeDir, 'settings.json'), '{}');

      const files = await findSettingsFiles(getTestDir());
      expect(files).toHaveLength(1);
      expect(files[0]).toContain('settings.json');
    });

    it('should find settings.local.json', async () => {
      const claudeDir = join(getTestDir(), '.claude');
      await mkdir(claudeDir, { recursive: true });
      await writeFile(join(claudeDir, 'settings.json'), '{}');
      await writeFile(join(claudeDir, 'settings.local.json'), '{}');

      const files = await findSettingsFiles(getTestDir());
      expect(files).toHaveLength(2);
      expect(files.some((f) => f.includes('settings.local.json'))).toBe(true);
    });
  });

  describe('findHooksFiles', () => {
    it('should not find .claude/hooks.json (hooks live in settings.json)', async () => {
      const claudeDir = join(getTestDir(), '.claude');
      await mkdir(claudeDir, { recursive: true });
      await writeFile(join(claudeDir, 'hooks.json'), '{}');

      const files = await findHooksFiles(getTestDir());
      expect(files).toHaveLength(0);
    });

    it('should find hooks/hooks.json (plugin location)', async () => {
      const hooksDir = join(getTestDir(), 'hooks');
      await mkdir(hooksDir, { recursive: true });
      await writeFile(join(hooksDir, 'hooks.json'), '{}');

      const files = await findHooksFiles(getTestDir());
      expect(files).toHaveLength(1);
      expect(files[0]).toContain('hooks/hooks.json');
    });
  });

  describe('findMcpFiles', () => {
    it('should find .mcp.json at project root', async () => {
      await writeFile(join(getTestDir(), '.mcp.json'), '{}');

      const files = await findMcpFiles(getTestDir());
      expect(files).toHaveLength(1);
      expect(files[0]).toContain('.mcp.json');
    });

    it('should not find .claude/mcp.json (wrong location)', async () => {
      const claudeDir = join(getTestDir(), '.claude');
      await mkdir(claudeDir, { recursive: true });
      await writeFile(join(claudeDir, 'mcp.json'), '{}');

      const files = await findMcpFiles(getTestDir());
      // mcp.json inside .claude/ should not match
      expect(files.every((f) => !f.endsWith('.claude/mcp.json'))).toBe(true);
    });
  });

  describe('findLspFiles', () => {
    it('should find .claude/lsp.json', async () => {
      const claudeDir = join(getTestDir(), '.claude');
      await mkdir(claudeDir, { recursive: true });
      await writeFile(join(claudeDir, 'lsp.json'), '{}');

      const files = await findLspFiles(getTestDir());
      expect(files).toHaveLength(1);
      expect(files[0]).toContain('lsp.json');
    });
  });

  describe('findPluginManifests', () => {
    it('should find plugin.json at root', async () => {
      await writeFile(join(getTestDir(), 'plugin.json'), '{}');

      const files = await findPluginManifests(getTestDir());
      expect(files).toHaveLength(1);
      expect(files[0]).toContain('plugin.json');
    });

    it('should find .claude-plugin/plugin.json (legacy)', async () => {
      const pluginDir = join(getTestDir(), '.claude-plugin');
      await mkdir(pluginDir, { recursive: true });
      await writeFile(join(pluginDir, 'plugin.json'), '{}');

      const files = await findPluginManifests(getTestDir());
      expect(files).toHaveLength(1);
      expect(files[0]).toContain('.claude-plugin/plugin.json');
    });

    it('should find both root and legacy locations', async () => {
      await writeFile(join(getTestDir(), 'plugin.json'), '{}');
      const pluginDir = join(getTestDir(), '.claude-plugin');
      await mkdir(pluginDir, { recursive: true });
      await writeFile(join(pluginDir, 'plugin.json'), '{}');

      const files = await findPluginManifests(getTestDir());
      expect(files).toHaveLength(2);
    });
  });

  describe('findApprovalsFiles', () => {
    async function writeTree(paths: string[]): Promise<void> {
      for (const path of paths) {
        await mkdir(join(getTestDir(), path, '..'), { recursive: true });
        await writeFile(join(getTestDir(), path), 'version: 1\n');
      }
    }
    const relativeNames = (files: string[]) =>
      files.map((file) => file.replace(getTestDir() + '/', '')).sort();

    it('finds policy files in any directory and classifier definitions at the root', async () => {
      await writeTree([
        '.claude/approvals.yml',
        'services/billing/.claude/approvals.yaml',
        '.claude/classifiers/change_risk/def.yml',
        'services/billing/.claude/classifiers/other/def.yml',
      ]);

      expect(relativeNames(await findApprovalsFiles(getTestDir()))).toEqual([
        '.claude/approvals.yml',
        '.claude/classifiers/change_risk/def.yml',
        'services/billing/.claude/approvals.yaml',
      ]);
    });

    it('skips approvals.yaml where approvals.yml is present', async () => {
      await writeTree(['.claude/approvals.yml', '.claude/approvals.yaml']);

      expect(relativeNames(await findApprovalsFiles(getTestDir()))).toEqual([
        '.claude/approvals.yml',
      ]);
    });

    it('matches the filenames exactly', async () => {
      await writeTree(['.claude/Approvals.yml', '.claude/classifiers/risk/Def.yml']);

      expect(await findApprovalsFiles(getTestDir())).toEqual([]);
    });
  });

  describe('findAllFormattableFiles', () => {
    it('should return categorized results', async () => {
      // Create markdown files
      await writeFile(join(getTestDir(), 'CLAUDE.md'), '# Root');

      // Create JSON files
      const claudeDir = join(getTestDir(), '.claude');
      await mkdir(claudeDir, { recursive: true });
      await writeFile(join(claudeDir, 'settings.json'), '{}');

      // Create shell files
      await writeFile(join(claudeDir, 'test.sh'), '#!/bin/bash\necho hello');

      const result = await findAllFormattableFiles(getTestDir());

      expect(result).toHaveProperty('markdown');
      expect(result).toHaveProperty('json');
      expect(result).toHaveProperty('yaml');
      expect(result).toHaveProperty('shell');

      expect(result.markdown.length).toBeGreaterThanOrEqual(1);
      expect(result.json.length).toBeGreaterThanOrEqual(1);
      expect(result.shell.length).toBeGreaterThanOrEqual(1);
    });

    it('includes the AGENTS.md files the CLAUDE.md validator checks', async () => {
      await writeFile(join(getTestDir(), 'AGENTS.md'), '# Agents');

      const result = await findAllFormattableFiles(getTestDir());

      expect(result.markdown.map((file) => basename(file))).toEqual(['AGENTS.md']);
    });

    it('leaves AGENTS.md out when a CLAUDE.md makes Claude Code read it instead', async () => {
      await writeFile(join(getTestDir(), 'CLAUDE.md'), '# Claude');
      await writeFile(join(getTestDir(), 'AGENTS.md'), '# Agents');

      const result = await findAllFormattableFiles(getTestDir());

      expect(result.markdown.map((file) => basename(file))).toEqual(['CLAUDE.md']);
    });

    it('includes AGENTS.md beside CLAUDE.md when configured to read both files', async () => {
      await writeFile(join(getTestDir(), 'CLAUDE.md'), '# Claude');
      await writeFile(join(getTestDir(), 'AGENTS.md'), '# Agents');

      const result = await findAllFormattableFiles(getTestDir(), {
        instructionFiles: 'claude-md-and-agents-md',
      });

      expect(result.markdown.map((file) => basename(file)).sort()).toEqual([
        'AGENTS.md',
        'CLAUDE.md',
      ]);
    });

    it('keeps imported instructions inside the project and within the reader limit', async () => {
      const root = join(getTestDir(), 'project');
      await mkdir(root);
      await writeFile(join(root, 'CLAUDE.md'), '@a.md\n@AGENTS.override.md');
      await writeFile(join(root, 'a.md'), '@b.md');
      await writeFile(join(root, 'b.md'), '@c.md');
      await writeFile(join(root, 'c.md'), '@d.md');
      await writeFile(join(root, 'd.md'), '@AGENTS.md');
      await writeFile(join(root, 'AGENTS.md'), '# Beyond four hops');
      const outside = join(getTestDir(), 'shared.md');
      await writeFile(outside, '# Shared');
      await symlink(outside, join(root, 'AGENTS.override.md'));
      const files = await findAllFormattableFiles(root);
      expect(files.markdown).toEqual([join(root, 'CLAUDE.md')]);
    });

    it('should find nested CLAUDE.md files', async () => {
      await writeFile(join(getTestDir(), 'CLAUDE.md'), '# Root');
      await mkdir(join(getTestDir(), 'src'), { recursive: true });
      await writeFile(join(getTestDir(), 'src', 'CLAUDE.md'), '# Src');

      const result = await findAllFormattableFiles(getTestDir());
      const claudeFiles = result.markdown.filter((f) => f.includes('CLAUDE.md'));
      expect(claudeFiles.length).toBeGreaterThanOrEqual(2);
    });

    it('should find skill files', async () => {
      const skillDir = join(getTestDir(), '.claude', 'skills', 'my-skill');
      await mkdir(skillDir, { recursive: true });
      await writeFile(join(skillDir, 'SKILL.md'), '---\nname: test\n---\n# Skill');

      const result = await findAllFormattableFiles(getTestDir());
      expect(result.markdown.some((f) => f.includes('SKILL.md'))).toBe(true);
    });

    it('should find agent files', async () => {
      const agentsDir = join(getTestDir(), '.claude', 'agents');
      await mkdir(agentsDir, { recursive: true });
      await writeFile(join(agentsDir, 'helper.md'), '---\nname: helper\n---\n# Agent');

      const result = await findAllFormattableFiles(getTestDir());
      expect(result.markdown.some((f) => f.includes('agents/helper.md'))).toBe(true);
    });

    it('should exclude node_modules', async () => {
      const nmDir = join(getTestDir(), 'node_modules', 'pkg');
      await mkdir(nmDir, { recursive: true });
      await writeFile(join(nmDir, 'CLAUDE.md'), '# Ignored');

      const result = await findAllFormattableFiles(getTestDir());
      expect(result.markdown.length).toBe(0);
    });
  });
});
