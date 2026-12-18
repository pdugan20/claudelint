import { readFileSync } from 'fs';
import { join } from 'path';
import { schemaPaths } from '../../scripts/upstream/schema-keys';
import { CodexMcpServerSchema } from '../../src/schemas/codex-config.schema';

/**
 * The Codex configuration reference lists every MCP server setting as
 * key: "mcp_servers.<id>.<setting>". CodexMcpServerSchema must model exactly those.
 */
describe('Codex MCP server settings', () => {
  const page = readFileSync(
    join(__dirname, '../../docs-baseline/codex-config-reference.md'),
    'utf8'
  );
  const documented = [...page.matchAll(/key: "mcp_servers\.<id>\.([^"]+)"/g)]
    .map((match) => match[1])
    .filter((key) => !key.startsWith('identity'))
    .map((key) => key.replace('<tool>', '*'));

  it('match the configuration reference in both directions', () => {
    expect(documented.length).toBeGreaterThanOrEqual(30);
    // env_vars entries' fields are documented inside the env_vars type, not as their own keys.
    const modeled = [...schemaPaths(CodexMcpServerSchema)].filter(
      (path) => path !== 'oauth' && path !== 'tools' && !path.startsWith('env_vars.')
    );
    expect(modeled.sort()).toEqual([...new Set(documented)].sort());
  });
});
