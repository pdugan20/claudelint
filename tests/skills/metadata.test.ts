/**
 * Metadata Consistency Tests for Bundled Skills
 *
 * Verifies that:
 * - Skill versions use semantic versioning
 * - The README links to the plugin guide, which documents each shipped skill
 * - No obsolete command names referenced
 */

import { readFileSync, readdirSync, existsSync } from 'fs';
import { join } from 'path';
import { examples } from '../../scripts/check/markdown-examples';

const SKILLS_DIR = join(__dirname, '../../skills');
const README_PATH = join(__dirname, '../../README.md');

/**
 * Parse frontmatter from a SKILL.md file
 * Handles both single-line values and YAML arrays
 */
function parseFrontmatter(content: string): Record<string, any> {
  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
  if (!frontmatterMatch) {
    throw new Error('No frontmatter found');
  }

  const frontmatterText = frontmatterMatch[1];
  const result: Record<string, any> = {};
  const lines = frontmatterText.split('\n');

  let currentKey: string | null = null;
  let currentArray: string[] = [];

  lines.forEach((line) => {
    // Check if this is a key-value line
    const keyValueMatch = line.match(/^([\w-]+):\s*(.*)$/);

    if (keyValueMatch) {
      // If we were building an array, save it
      if (currentKey && currentArray.length > 0) {
        result[currentKey] = currentArray;
        currentArray = [];
      }

      const [, key, value] = keyValueMatch;
      currentKey = key;

      // If value is present on same line, it's a simple value
      if (value.trim()) {
        result[key] = value.trim();
        currentKey = null;
      }
      // Otherwise, expect array items on following lines
    } else if (currentKey) {
      // Check if this is an array item
      const arrayItemMatch = line.match(/^\s+-\s+(.+)$/);
      if (arrayItemMatch) {
        currentArray.push(arrayItemMatch[1].trim());
      }
    }
  });

  // Save any remaining array
  if (currentKey && currentArray.length > 0) {
    result[currentKey] = currentArray;
  }

  return result;
}

/**
 * Get all skill directories
 */
function getSkillDirs(): string[] {
  if (!existsSync(SKILLS_DIR)) {
    return [];
  }
  return readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory())
    .map((dirent) => dirent.name)
    .filter((name) => !name.startsWith('.')); // Exclude .DS_Store, etc.
}

/**
 * Get skill metadata from SKILL.md
 */
function getSkillMetadata(skillName: string): Record<string, any> | null {
  const skillMdPath = join(SKILLS_DIR, skillName, 'SKILL.md');
  if (!existsSync(skillMdPath)) {
    return null;
  }

  const content = readFileSync(skillMdPath, 'utf-8');
  return parseFrontmatter(content);
}

describe('Skill Metadata Consistency', () => {
  let readmeContent: string;
  let skillDirs: string[];

  beforeAll(() => {
    readmeContent = readFileSync(README_PATH, 'utf-8');
    skillDirs = getSkillDirs();
  });

  describe('Skill Versions', () => {
    it('should have at least one skill', () => {
      expect(skillDirs.length).toBeGreaterThan(0);
    });

    it.each(getSkillDirs())('skill %s should have version field in SKILL.md', (skillName) => {
      const metadata = getSkillMetadata(skillName);
      expect(metadata).not.toBeNull();
      expect(metadata?.version).toBeDefined();
      expect(metadata?.version).toMatch(/^\d+\.\d+\.\d+/); // Semantic versioning
    });
  });

  describe('Plugin documentation', () => {
    const guide = readFileSync(
      join(__dirname, '../../website/integrations/claude-code-plugin.md'),
      'utf-8'
    );

    it('links to the complete plugin guide from the quick start', () => {
      expect(readmeContent).toContain('https://claudelint.com/integrations/claude-code-plugin)');
    });

    it.each([
      ['format-agent-files/SKILL.md', '#!/bin/sh'],
      ['validate-all/references/configuration.md', '#!/bin/sh'],
      ['validate-all/SKILL.md', 'check-all --format json'],
    ])('keeps the standalone example in %s usable outside the plugin', (file, marker) => {
      const sample = examples(join(SKILLS_DIR, file)).find(({ code }) => code.includes(marker));
      expect(sample?.code).toContain('node ./node_modules/claude-code-lint/bin/claudelint ');
      expect(sample?.code).not.toMatch(/CLAUDE_(?:PLUGIN_ROOT|SKILL_DIR)/);
    });

    it('lists each shipped skill exactly once with its source and a description', () => {
      const rows = [...guide.matchAll(/^\| \[`([^`]+)`\]\(([^)]+)\) \| (.+?) \|$/gm)];
      expect(rows.map(([, name]) => name).sort()).toEqual([...skillDirs].sort());
      for (const [, name, url, description] of rows) {
        expect(url).toBe(
          `https://github.com/pdugan20/claudelint/blob/main/skills/${name}/SKILL.md`
        );
        expect(getSkillMetadata(name)?.name).toBe(name);
        expect(description.trim()).not.toBe('');
      }
    });
  });

  describe('Obsolete References', () => {
    // Old skill names that were renamed (as they would appear in skill invocations)
    const obsoleteSkillInvocations = [
      '/validate-agents-md', // Renamed to validate-cc-md, then validate-instructions
      '/validate"', // Renamed to validate-all (note the quote to avoid matching validate-all)
      '`validate-agents-md`', // Code references
      '/validate-cc-md', // Renamed to validate-instructions
      '/format-cc', // Renamed to format-agent-files
      '/optimize-cc-md', // Renamed to optimize-instructions
    ];

    it('should not reference old skill invocations in SKILL.md files', () => {
      skillDirs.forEach((skillName) => {
        if (skillName === 'lib') {
          return;
        }

        const skillMdPath = join(SKILLS_DIR, skillName, 'SKILL.md');
        if (!existsSync(skillMdPath)) {
          return;
        }

        const content = readFileSync(skillMdPath, 'utf-8');

        obsoleteSkillInvocations.forEach((obsoleteInvocation) => {
          expect(content).not.toContain(obsoleteInvocation);
        });
      });
    });

    it('should not reference old skill invocations in the README or plugin guide', () => {
      const guide = readFileSync(
        join(__dirname, '../../website/integrations/claude-code-plugin.md'),
        'utf-8'
      );
      obsoleteSkillInvocations.forEach((obsoleteInvocation) => {
        expect(readmeContent).not.toContain(obsoleteInvocation);
        expect(guide).not.toContain(obsoleteInvocation);
      });
    });
  });

  describe('Required Frontmatter Fields', () => {
    it.each(getSkillDirs())('skill %s should have name field', (skillName) => {
      if (skillName === 'lib') {
        return;
      }

      const metadata = getSkillMetadata(skillName);
      expect(metadata).not.toBeNull();
      expect(metadata?.name).toBeDefined();
      expect(metadata?.name).toBe(skillName); // Name should match directory
    });

    it.each(getSkillDirs())(
      'skill %s should have description field (min 10 chars)',
      (skillName) => {
        if (skillName === 'lib') {
          return;
        }

        const metadata = getSkillMetadata(skillName);
        expect(metadata).not.toBeNull();
        expect(metadata?.description).toBeDefined();
        expect(metadata?.description.length).toBeGreaterThanOrEqual(10);
      }
    );
  });

  describe('Standard Fields', () => {
    it.each(getSkillDirs())('allows only package discovery before approval in %s', (name) => {
      const dir = join(SKILLS_DIR, name);
      const skill = readFileSync(join(dir, 'SKILL.md'), 'utf8');
      const script = readFileSync(join(dir, name + '.sh'), 'utf8');
      const lookup = 'node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/resolve-cli.js" --json';
      const grants: string[] = parseFrontmatter(skill)['allowed-tools'];
      expect(grants.filter((tool) => tool.startsWith('Bash'))).toEqual([`Bash(${lookup})`]);
      expect(skill).toContain('\n' + lookup + '\n');
      expect(skill).toContain('\nnode "<verified-cli>" ');
      expect(skill).not.toMatch(/^(?:claudelint |npx |npm exec )/m);
      expect(script).toContain('/.claude-plugin/scripts/resolve-cli.js');
      expect(script).not.toMatch(/\bnpx\b|npm exec/);
    });

    it.each(getSkillDirs())(
      'skill %s should not have disable-model-invocation: true (allows Claude auto-discovery)',
      (skillName) => {
        if (skillName === 'lib') {
          return;
        }

        const skillMdPath = join(SKILLS_DIR, skillName, 'SKILL.md');
        if (!existsSync(skillMdPath)) {
          return;
        }

        const content = readFileSync(skillMdPath, 'utf-8');
        expect(content).not.toContain('disable-model-invocation: true');
      }
    );

    it.each(getSkillDirs())('skill %s should have allowed-tools field', (skillName) => {
      if (skillName === 'lib') {
        return;
      }

      const skillMdPath = join(SKILLS_DIR, skillName, 'SKILL.md');
      if (!existsSync(skillMdPath)) {
        return;
      }

      const content = readFileSync(skillMdPath, 'utf-8');

      // allowed-tools can be in frontmatter or as a YAML array
      expect(content.includes('allowed-tools:') || content.includes('allowedTools:')).toBe(true);
    });

    it.each(getSkillDirs())(
      'skill %s should not have non-official tags or dependencies fields',
      (skillName) => {
        if (skillName === 'lib') {
          return;
        }

        const metadata = getSkillMetadata(skillName);
        expect(metadata).not.toBeNull();

        // tags and dependencies are not part of the official Anthropic spec
        expect(metadata?.tags).toBeUndefined();
        expect(metadata?.dependencies).toBeUndefined();
      }
    );
  });
});
