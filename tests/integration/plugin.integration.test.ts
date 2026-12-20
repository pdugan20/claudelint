import { spawnSync } from 'child_process';
import { join } from 'path';
import { readFileSync, statSync } from 'fs';

/** A healthy plugin must validate its own project without any CLI errors. */
function runCLI(bin: string, args: string[], cwd: string) {
  const { error, status, stdout, stderr } = spawnSync(bin, args, {
    cwd,
    encoding: 'utf-8',
    maxBuffer: 8 * 1024 * 1024,
  });
  if (error) throw error;
  expect(status).toBe(0);
  return { output: stdout + stderr, stdout };
}

describe('Plugin Integration Tests', () => {
  const projectRoot = join(__dirname, '../..');
  const pluginJsonPath = join(projectRoot, '.claude-plugin/plugin.json');
  const claudelintBin = join(projectRoot, 'bin/claudelint');

  describe('Plugin Manifest', () => {
    it('should have valid plugin.json in .claude-plugin directory', () => {
      expect(() => {
        const content = readFileSync(pluginJsonPath, 'utf-8');
        JSON.parse(content);
      }).not.toThrow();
    });

    it('should have required plugin fields', () => {
      const plugin = JSON.parse(readFileSync(pluginJsonPath, 'utf-8'));

      // Plugin manifest no longer lists skills - they're auto-discovered from skills/ directory
      expect(plugin.name).toBe('claudelint');
      expect(plugin.description).toBeDefined();
      expect(plugin.version).toBeDefined();
    });

    it('should validate successfully', () => {
      const { output } = runCLI(claudelintBin, ['validate-plugin'], projectRoot);

      expect(output).toContain('All checks passed');
    });
  });

  describe('Skills Validation', () => {
    const skills = [
      'validate-all',
      'validate-instructions',
      'validate-skills',
      'validate-settings',
      'validate-hooks',
      'validate-mcp',
      'validate-plugin',
      'format-agent-files',
      'optimize-instructions',
    ];

    skills.forEach((skillName) => {
      describe(`${skillName} skill`, () => {
        const skillPath = join(projectRoot, 'skills', skillName);

        it('should have SKILL.md file', () => {
          const skillMdPath = join(skillPath, 'SKILL.md');
          expect(() => {
            readFileSync(skillMdPath, 'utf-8');
          }).not.toThrow();
        });

        it('should have valid frontmatter', () => {
          const skillMdPath = join(skillPath, 'SKILL.md');
          const content = readFileSync(skillMdPath, 'utf-8');

          expect(content).toMatch(/^---/);
          expect(content).toMatch(/name:/);
          expect(content).toMatch(/description:/);
          expect(content).toMatch(/version:/);
        });

        it('should have executable shell script', () => {
          const scriptPath = join(skillPath, `${skillName}.sh`);
          expect(statSync(scriptPath).mode & 0o111).not.toBe(0);
        });

        it('should have shebang in shell script', () => {
          const scriptPath = join(skillPath, `${skillName}.sh`);
          const content = readFileSync(scriptPath, 'utf-8');
          expect(content).toMatch(/^#!/);
        });
      });
    });
  });

  describe('Hooks Configuration', () => {
    it('should have valid hooks.json', () => {
      const hooksPath = join(projectRoot, '.claude/hooks/hooks.json');
      expect(() => {
        const content = readFileSync(hooksPath, 'utf-8');
        JSON.parse(content);
      }).not.toThrow();
    });

    it('should validate successfully', () => {
      const { output } = runCLI(claudelintBin, ['validate-hooks'], projectRoot);

      expect(output).toContain('All checks passed');
    });

    it('should have SessionStart hook', () => {
      const hooksPath = join(projectRoot, '.claude/hooks/hooks.json');
      const hooksConfig = JSON.parse(readFileSync(hooksPath, 'utf-8'));

      expect(hooksConfig.hooks).toBeDefined();
      expect(hooksConfig.hooks.SessionStart).toBeDefined();
      expect(hooksConfig.hooks.SessionStart.length).toBeGreaterThan(0);

      const firstMatcherGroup = hooksConfig.hooks.SessionStart[0];
      expect(firstMatcherGroup.hooks).toBeDefined();
      expect(firstMatcherGroup.hooks[0].type).toBe('command');
      expect(firstMatcherGroup.hooks[0].command).toContain('claudelint check-all');
    });
  });

  describe('CLI Commands', () => {
    it('should run check-all successfully', () => {
      const { output } = runCLI(
        claudelintBin,
        ['check-all', '--no-cache', '--format', 'compact'],
        projectRoot
      );
      expect(output).toMatch(/Checked [1-9]\d* files? across [1-9]\d* categories/);
      expect(output).toContain('No problems found');
    });

    it.each([
      'validate-claude-md',
      'validate-skills',
      'validate-settings',
      'validate-hooks',
      'validate-mcp',
      'validate-plugin',
    ])('should run validate commands with %s', (command) => {
      const { output } = runCLI(claudelintBin, [command], projectRoot);
      expect(output).toContain('All checks passed');
    });

    it('should support --format json', () => {
      const { stdout } = runCLI(
        claudelintBin,
        ['check-all', '--no-cache', '--format', 'json'],
        projectRoot
      );
      expect(JSON.parse(stdout)).toMatchObject({ valid: true, validators: expect.any(Array) });
    });

    it('should support --verbose flag', () => {
      const { output } = runCLI(
        claudelintBin,
        ['check-all', '--no-cache', '--verbose'],
        projectRoot
      );
      expect(output).toContain('Timing:');
    });
  });

  describe('Configuration Files', () => {
    it('should have example configuration files', () => {
      const exampleConfigPath = join(projectRoot, '.claudelintrc.example.json');
      const exampleIgnorePath = join(projectRoot, '.claudelintignore.example');

      expect(() => {
        readFileSync(exampleConfigPath, 'utf-8');
      }).not.toThrow();

      expect(() => {
        readFileSync(exampleIgnorePath, 'utf-8');
      }).not.toThrow();
    });

    it('should have valid example config JSON', () => {
      const exampleConfigPath = join(projectRoot, '.claudelintrc.example.json');
      const content = readFileSync(exampleConfigPath, 'utf-8');

      expect(() => {
        JSON.parse(content);
      }).not.toThrow();

      const config = JSON.parse(content);
      expect(config.rules).toBeDefined();
      expect(config.output).toBeDefined();
    });
  });
});
