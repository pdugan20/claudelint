import { SkillsValidator } from '../../src/validators/skills';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { setupTestDir } from '../helpers/test-utils';

describe('SkillsValidator', () => {
  const { getTestDir } = setupTestDir();

  it('flags a leading byte-order mark only for a Codex target', async () => {
    const file = join(getTestDir(), '.agents/skills/demo/SKILL.md');
    const source =
      '---\nname: demo\ndescription: Demonstrates how to check a project.\n---\n\n# Demo\n';
    const validate = async (content: string, targets: ('claude-code' | 'codex')[]) => {
      const result = await new SkillsValidator({
        projectRoot: getTestDir(),
        stdinFilename: file,
        stdinContent: content,
        config: { targets },
      }).validate();
      return result.errors.filter((error) => /byte-order mark/.test(error.message));
    };
    expect(await validate(source, ['codex'])).toEqual([]);
    expect(await validate('\uFEFF' + source, ['claude-code'])).toEqual([]);
    expect(await validate('\uFEFF--- divider only\n', ['codex'])).toEqual([]);
    expect(await validate(source + 'Body with a \uFEFF mark', ['codex'])).toEqual([]);
    for (const targets of [['codex'], ['claude-code', 'codex']] as const) {
      expect(await validate('\uFEFF' + source, [...targets])).toEqual([
        expect.objectContaining({ file, line: 1, message: expect.stringContaining('Codex') }),
      ]);
    }
  });

  async function createSkill(skillName: string, frontmatter: Record<string, unknown>) {
    const skillDir = join(getTestDir(), '.claude', 'skills', skillName);
    await mkdir(skillDir, { recursive: true });

    const skillMd = join(skillDir, 'SKILL.md');
    const content = `---
${Object.entries(frontmatter)
  .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
  .join('\n')}
---

# ${frontmatter.name}

This is the skill body content.
`;
    await writeFile(skillMd, content);
    return skillMd;
  }

  async function createRootLevelSkill(skillName: string, frontmatter: Record<string, unknown>) {
    const skillDir = join(getTestDir(), 'skills', skillName);
    await mkdir(skillDir, { recursive: true });

    const skillMd = join(skillDir, 'SKILL.md');
    const content = `---
${Object.entries(frontmatter)
  .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
  .join('\n')}
---

# ${frontmatter.name}

This is the skill body content.
`;
    await writeFile(skillMd, content);
    return skillMd;
  }

  async function createDirectSkill(skillName: string, frontmatter: Record<string, unknown>) {
    const skillDir = join(getTestDir(), skillName);
    await mkdir(skillDir, { recursive: true });

    const skillMd = join(skillDir, 'SKILL.md');
    const content = `---
${Object.entries(frontmatter)
  .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
  .join('\n')}
---

# ${frontmatter.name}

This is the skill body content.
`;
    await writeFile(skillMd, content);
    return skillMd;
  }

  describe('Orchestration', () => {
    it('suppresses only the selected body line after the skill header', async () => {
      const skill = await createSkill('news', { name: 'news', description: 'Check product news' });
      const lines = [
        '---',
        'name: news',
        'description: Check product news',
        '---',
        '',
        '',
        '<!-- claudelint-disable-next-line skill-time-sensitive-content -->',
        'Today',
        'Today',
      ];
      await writeFile(skill, lines.join('\r\n'));
      const result = await new SkillsValidator({
        path: getTestDir(),
        config: {
          reportUnusedDisableDirectives: true,
          rules: { 'skill-time-sensitive-content': 'error' },
        },
      }).validate();
      expect(
        result.errors.filter((e) => e.ruleId === 'skill-time-sensitive-content').map((e) => e.line)
      ).toEqual([9]);
      expect(result.warnings.some((w) => w.message.includes('Unused disable'))).toBe(false);
    });
    it('should validate valid skill', async () => {
      await createSkill('test-skill', {
        name: 'test-skill',
        description: 'Test skill for validation',
      });

      const validator = new SkillsValidator({ path: getTestDir() });
      const result = await validator.validate();

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should aggregate results from multiple skills', async () => {
      await createSkill('skill-one', {
        name: 'skill-one',
        description: 'First skill',
      });

      await createSkill('skill-two', {
        name: 'skill-two',
        description: 'Second skill',
      });

      await createSkill('skill-three', {
        name: 'skill-three',
        description: 'Third skill',
      });

      const validator = new SkillsValidator({ path: getTestDir() });
      const result = await validator.validate();

      expect(result.valid).toBe(true);
    });

    it('should validate only specified skill when path provided', async () => {
      await createSkill('skill-one', {
        name: 'skill-one',
        description: 'First skill',
      });

      await createSkill('skill-two', {
        name: 'skill-two',
        description: 'Second skill',
      });

      const skillOnePath = join(getTestDir(), '.claude', 'skills', 'skill-one');
      const validator = new SkillsValidator({ path: skillOnePath });
      const result = await validator.validate();

      expect(result.valid).toBe(true);
    });

    it('should handle missing skills directory', async () => {
      const validator = new SkillsValidator({ path: getTestDir() });
      const result = await validator.validate();

      // No skills found is not an error - just an empty result
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.warnings).toHaveLength(0);
    });

    it('should handle schema validation errors', async () => {
      const skillDir = join(getTestDir(), '.claude', 'skills', 'bad-skill');
      await mkdir(skillDir, { recursive: true });
      const skillMd = join(skillDir, 'SKILL.md');
      await writeFile(
        skillMd,
        `---
name: bad-skill
description: 123
---

Content here.
`
      );

      const validator = new SkillsValidator({ path: getTestDir() });
      const result = await validator.validate();

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should find skills in root-level skills/ directory', async () => {
      await createRootLevelSkill('root-skill', {
        name: 'root-skill',
        description: 'A root-level skill',
      });

      const validator = new SkillsValidator({ path: getTestDir() });
      const result = await validator.validate();

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should find skills when --path points directly to a skills directory', async () => {
      await createDirectSkill('direct-skill', {
        name: 'direct-skill',
        description: 'A directly referenced skill',
      });

      const validator = new SkillsValidator({ path: getTestDir() });
      const result = await validator.validate();

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('agents/openai.yaml', () => {
    it("checks a skill's agents/openai.yaml alongside its SKILL.md", async () => {
      const skillDir = join(getTestDir(), '.agents', 'skills', 'notes');
      await mkdir(join(skillDir, 'agents'), { recursive: true });
      await writeFile(
        join(skillDir, 'SKILL.md'),
        '---\nname: notes\ndescription: Drafts release notes from merged pull requests\n---\n\n# Notes\n'
      );
      await writeFile(
        join(skillDir, 'agents', 'openai.yaml'),
        'policy:\n  allow_implicit_invocation: "no"\n'
      );

      const result = await new SkillsValidator({ path: getTestDir() }).validate();

      expect(result.errors).toEqual([
        expect.objectContaining({
          ruleId: 'skill-openai-yaml-invalid',
          file: join(skillDir, 'agents', 'openai.yaml'),
        }),
      ]);
    });

    it('skips agents/openai.yaml when .claudelintignore excludes it', async () => {
      const skillDir = join(getTestDir(), '.agents', 'skills', 'notes');
      await mkdir(join(skillDir, 'agents'), { recursive: true });
      await writeFile(
        join(skillDir, 'SKILL.md'),
        '---\nname: notes\ndescription: Drafts release notes from merged pull requests\n---\n\n# Notes\n'
      );
      await writeFile(join(skillDir, 'agents', 'openai.yaml'), 'policy: [\n');
      await writeFile(join(getTestDir(), '.claudelintignore'), '**/agents/openai.yaml\n');

      const result = await new SkillsValidator({ path: getTestDir() }).validate();

      expect(result.errors).toEqual([]);
    });
  });

  describe('script files', () => {
    const DANGEROUS_SCRIPT = '#!/usr/bin/env bash\nset -euo pipefail\n# Clean up\nrm -rf /\n';

    async function createNotesSkill(): Promise<string> {
      const skillDir = join(getTestDir(), '.agents', 'skills', 'notes');
      await mkdir(skillDir, { recursive: true });
      await writeFile(
        join(skillDir, 'SKILL.md'),
        '---\nname: notes\ndescription: Drafts release notes from merged pull requests\n---\n\n# Notes\n'
      );
      return skillDir;
    }

    async function dangerousCommandFiles(): Promise<string[]> {
      const result = await new SkillsValidator({ path: getTestDir() }).validate();
      return result.errors
        .filter((error) => error.ruleId === 'skill-dangerous-command')
        .map((error) => error.file ?? '');
    }

    it('checks scripts beside SKILL.md', async () => {
      const skillDir = await createNotesSkill();
      await writeFile(join(skillDir, 'clean.sh'), DANGEROUS_SCRIPT);

      expect(await dangerousCommandFiles()).toEqual([join(skillDir, 'clean.sh')]);
    });

    it("checks scripts in the skill's scripts/ folder and its subfolders", async () => {
      const skillDir = await createNotesSkill();
      await mkdir(join(skillDir, 'scripts', 'lib'), { recursive: true });
      await writeFile(join(skillDir, 'scripts', 'clean.sh'), DANGEROUS_SCRIPT);
      await writeFile(join(skillDir, 'scripts', 'lib', 'reset.sh'), DANGEROUS_SCRIPT);

      expect(await dangerousCommandFiles()).toEqual([
        join(skillDir, 'scripts', 'clean.sh'),
        join(skillDir, 'scripts', 'lib', 'reset.sh'),
      ]);
    });

    it('skips installed dependencies and scripts that .claudelintignore excludes', async () => {
      const skillDir = await createNotesSkill();
      await mkdir(join(skillDir, 'scripts', 'node_modules', 'pkg'), { recursive: true });
      await writeFile(join(skillDir, 'scripts', 'node_modules', 'pkg', 'x.sh'), DANGEROUS_SCRIPT);
      await writeFile(join(skillDir, 'scripts', 'generated.sh'), DANGEROUS_SCRIPT);
      await writeFile(join(skillDir, 'generated.sh'), DANGEROUS_SCRIPT);
      await writeFile(join(getTestDir(), '.claudelintignore'), '**/generated.sh\n');

      expect(await dangerousCommandFiles()).toEqual([]);
    });
  });
});
