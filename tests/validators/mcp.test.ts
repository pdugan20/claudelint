import { MCPValidator } from '../../src/validators/mcp';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { setupTestDir } from '../helpers/test-utils';

describe('MCPValidator', () => {
  const { getTestDir } = setupTestDir();

  async function createMCPFile(config: unknown) {
    const configDir = join(getTestDir(), '.claude');
    await mkdir(configDir, { recursive: true });

    const filePath = join(configDir, 'mcp.json');
    await writeFile(filePath, JSON.stringify(config, null, 2));
    return filePath;
  }

  describe('Orchestration', () => {
    it('should validate valid MCP configuration', async () => {
      const filePath = await createMCPFile({
        mcpServers: {
          myServer: {
            type: 'stdio',
            command: 'node',
            args: ['server.js'],
          },
        },
      });

      const validator = new MCPValidator({ path: filePath });
      const result = await validator.validate();

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should handle invalid JSON syntax', async () => {
      const configDir = join(getTestDir(), '.claude');
      await mkdir(configDir, { recursive: true });
      const filePath = join(configDir, 'mcp.json');
      await writeFile(filePath, '{ invalid json }');

      const validator = new MCPValidator({ path: filePath });
      const result = await validator.validate();

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should aggregate results from multiple servers', async () => {
      const filePath = await createMCPFile({
        mcpServers: {
          server1: {
            type: 'stdio',
            command: 'node',
            args: ['server1.js'],
          },
          server2: {
            type: 'stdio',
            command: 'node',
            args: ['server2.js'],
          },
        },
      });

      const validator = new MCPValidator({ path: filePath });
      const result = await validator.validate();

      expect(result.valid).toBe(true);
    });

    it('should validate flat format MCP configuration', async () => {
      const filePath = await createMCPFile({
        myServer: {
          command: 'node',
          args: ['server.js'],
        },
      });

      const validator = new MCPValidator({ path: filePath });
      const result = await validator.validate();

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should handle missing MCP files', async () => {
      const originalCwd = process.cwd();
      process.chdir(getTestDir());

      try {
        const validator = new MCPValidator();
        const result = await validator.validate();

        expect(result.valid).toBe(true);
        expect(result.errors).toHaveLength(0);
        expect(result.warnings).toHaveLength(0);
      } finally {
        process.chdir(originalCwd);
      }
    });
  });
});

describe('MCPValidator with Codex config.toml', () => {
  const { getTestDir } = setupTestDir();

  async function validateCodexConfig(content: string) {
    await mkdir(join(getTestDir(), '.codex'), { recursive: true });
    await writeFile(join(getTestDir(), '.codex', 'config.toml'), content);
    const originalCwd = process.cwd();
    process.chdir(getTestDir());
    try {
      return await new MCPValidator().validate();
    } finally {
      process.chdir(originalCwd);
    }
  }

  it('finds .codex/config.toml and checks its MCP servers only', async () => {
    const result = await validateCodexConfig(
      'model = "gpt-5.5"\n[mcp_servers.docs]\ncommand = "npx"\nargs = ["-y", "docs-mcp"]\n'
    );
    expect(result.errors).toHaveLength(0);
    expect(result.warnings).toHaveLength(0);
  });

  it('reports TOML syntax errors and server problems', async () => {
    const broken = await validateCodexConfig('[mcp_servers.docs\ncommand = "npx"\n');
    expect(broken.errors.map((e) => e.message)[0]).toMatch(/^Invalid TOML syntax/);

    const wrong = await validateCodexConfig('[mcp_servers.docs]\ncommand = "npx"\nheaders = {}\n');
    expect(wrong.errors).toHaveLength(0);
    expect(wrong.warnings.map((w) => w.ruleId)).toEqual(['mcp-codex-server-unknown-keys']);
  });
});
