import { PluginValidator } from '../../src/validators/plugin';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { setupTestDir } from '../helpers/test-utils';

describe('PluginValidator', () => {
  const { getTestDir } = setupTestDir();

  async function createPluginFile(manifest: unknown) {
    const pluginDir = join(getTestDir(), '.claude-plugin');
    await mkdir(pluginDir, { recursive: true });
    const filePath = join(pluginDir, 'plugin.json');
    await writeFile(filePath, JSON.stringify(manifest, null, 2));
    return filePath;
  }

  describe('Orchestration', () => {
    it('should validate valid plugin manifest', async () => {
      const filePath = await createPluginFile({
        name: 'test-plugin',
        version: '1.0.0',
        description: 'Test plugin',
      });

      const validator = new PluginValidator({ path: filePath });
      const result = await validator.validate();

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should handle invalid JSON syntax', async () => {
      const pluginDir = join(getTestDir(), '.claude-plugin');
      await mkdir(pluginDir, { recursive: true });
      const filePath = join(pluginDir, 'plugin.json');
      await writeFile(filePath, '{ invalid json }');

      const validator = new PluginValidator({ path: filePath });
      const result = await validator.validate();

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should handle missing plugin files', async () => {
      const originalCwd = process.cwd();
      process.chdir(getTestDir());

      try {
        const validator = new PluginValidator();
        const result = await validator.validate();

        expect(result.valid).toBe(true);
        expect(result.errors).toHaveLength(0);
        expect(result.warnings).toHaveLength(0);
      } finally {
        process.chdir(originalCwd);
      }
    });

    it('should skip a portable root plugin.json beside the Claude Code manifest', async () => {
      await createPluginFile({ name: 'test-plugin', version: '1.0.0', description: 'Test' });
      await writeFile(
        join(getTestDir(), 'plugin.json'),
        JSON.stringify({
          $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
          name: 'test-plugin',
          version: '1.0.0',
          keywords: ['portable'],
        })
      );

      const originalCwd = process.cwd();
      process.chdir(getTestDir());
      try {
        const result = await new PluginValidator().validate();
        expect(result.errors).toHaveLength(0);
        expect(result.warnings).toHaveLength(0);
      } finally {
        process.chdir(originalCwd);
      }
    });

    it('should still report a root plugin.json without the portable $schema', async () => {
      await writeFile(
        join(getTestDir(), 'plugin.json'),
        JSON.stringify({ name: 'test-plugin', version: '1.0.0', description: 'Test' })
      );

      const originalCwd = process.cwd();
      process.chdir(getTestDir());
      try {
        const result = await new PluginValidator().validate();
        expect(result.errors.map((e) => e.ruleId)).toContain('plugin-json-wrong-location');
      } finally {
        process.chdir(originalCwd);
      }
    });

    it('should check a portable manifest passed with --path against its own schema only', async () => {
      const filePath = join(getTestDir(), 'plugin.json');
      await writeFile(
        filePath,
        JSON.stringify({
          $schema: 'https://agent-plugins.org/schemas/1.1.0/plugin.schema.json',
          name: 'test-plugin',
          keywords: 'not-an-array',
        })
      );

      const result = await new PluginValidator({ path: filePath }).validate();
      expect(result.errors.map((e) => e.ruleId)).toEqual(['plugin-portable-manifest-invalid']);
      expect(result.errors[0].message).toMatch(/keywords/);
    });

    it('should find .codex-plugin/plugin.json and check its paths from the plugin root', async () => {
      await mkdir(join(getTestDir(), '.codex-plugin'), { recursive: true });
      await mkdir(join(getTestDir(), 'skills'), { recursive: true });
      await writeFile(
        join(getTestDir(), '.codex-plugin', 'plugin.json'),
        JSON.stringify({ name: 'test-plugin', skills: './skills/', apps: './.app.json' })
      );

      const originalCwd = process.cwd();
      process.chdir(getTestDir());
      try {
        const result = await new PluginValidator().validate();
        expect(result.errors.map((e) => [e.ruleId, e.message])).toEqual([
          ['plugin-codex-paths-invalid', 'apps points to a missing path: ./.app.json'],
        ]);
        expect(result.warnings).toHaveLength(0);
      } finally {
        process.chdir(originalCwd);
      }
    });

    it('should validate .claude-plugin/plugin.json even when it declares the portable $schema', async () => {
      const filePath = await createPluginFile({
        $schema: 'https://agent-plugins.org/schemas/1.1.0/plugin.schema.json',
        version: '1.0.0',
      });

      const result = await new PluginValidator({ path: filePath }).validate();
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.map((e) => e.message).join('\n')).toMatch(/name/);
    });
  });
});
