import {
  SettingsSchema,
  HooksConfigSchema,
  MCPServerSchema,
  PluginManifestSchema,
  MarketplacePluginEntrySchema,
  MarketplaceMetadataSchema,
} from '../../src/validators/schemas';
import { SkillFrontmatterSchema } from '../../src/schemas/skill-frontmatter.schema';
import { AgentFrontmatterSchema } from '../../src/schemas/agent-frontmatter.schema';
import { LSPConfigSchema } from '../../src/schemas/lsp-config.schema';
import { OutputStyleFrontmatterSchema } from '../../src/schemas/output-style-frontmatter.schema';

describe('current documented configuration', () => {
  it('measures the skill compatibility limit in code points', () => {
    const compatibility = '\u{1F4CA}'.repeat(500);
    expect(SkillFrontmatterSchema.safeParse({ compatibility }).success).toBe(true);
    expect(SkillFrontmatterSchema.safeParse({ compatibility: compatibility + 'a' }).success).toBe(
      false
    );
  });

  it('preserves optional skill metadata and full model identifiers', () => {
    const skill = {
      model: 'claude-opus-4-6',
      'disallowed-tools': ['AskUserQuestion'],
      background: false,
      metadata: { catalogId: 'example' },
      license: 'MIT',
      compatibility: 'Requires git',
    };
    expect(SkillFrontmatterSchema.parse(skill)).toEqual(skill);
    expect(SkillFrontmatterSchema.parse({})).toEqual({});
    expect(SkillFrontmatterSchema.safeParse({ 'disallowed-tools': true }).success).toBe(false);
    expect(SkillFrontmatterSchema.safeParse({ compatibility: 'x'.repeat(501) }).success).toBe(
      false
    );
  });
  it.each(['http', 'sse', 'streamable-http'])('preserves remote MCP options for %s', (type) => {
    const input = {
      type,
      url: 'https://example.com/mcp',
      headersHelper: 'get-headers',
      timeout: 30000,
      alwaysLoad: true,
      oauth: {
        clientId: 'app',
        callbackPort: 12345,
        authServerMetadataUrl: 'https://example.com/auth',
        scopes: 'read write',
      },
    };
    expect(MCPServerSchema.parse(input)).toEqual(input);
    expect(MCPServerSchema.safeParse({ ...input, headersHelper: [] }).success).toBe(false);
    expect(MCPServerSchema.safeParse({ ...input, oauth: { scopes: ['read'] } }).success).toBe(
      false
    );
  });
  it('allows only header-based authentication on WebSocket servers', () => {
    const server = { type: 'ws', url: 'wss://example.com/mcp', headersHelper: 'get-headers' };
    expect(MCPServerSchema.parse(server)).toEqual(server);
    expect(MCPServerSchema.safeParse({ ...server, oauth: { scopes: 'read' } }).success).toBe(false);
  });

  it.each(['http', 'streamable-http', 'sse'])(
    'preserves the %s MCP discovery cache opt-out',
    (type) => {
      const input = { type, url: 'https://example.com/mcp', discoveryCache: false, timeout: 1000 };
      expect(MCPServerSchema.parse(input)).toEqual(input);
      expect(MCPServerSchema.safeParse({ ...input, discoveryCache: 'false' }).success).toBe(false);
    }
  );

  it.each([{ command: 'node' }, { type: 'http', url: 'https://example.com' }])(
    'rejects an MCP timeout below the one-second minimum for %j',
    (server) => {
      expect(MCPServerSchema.safeParse({ ...server, timeout: 999 }).success).toBe(false);
    }
  );

  it('preserves stdio timeout and tool loading options', () => {
    const input = { command: 'node', args: ['server.js'], alwaysLoad: true, timeout: 5000 };
    expect(MCPServerSchema.parse(input)).toEqual(input);
    expect(MCPServerSchema.safeParse({ ...input, alwaysLoad: 'yes' }).success).toBe(false);
  });
  it('accepts newer plugin and marketplace fields', () => {
    const plugin = {
      name: 'example',
      displayName: 'Example',
      defaultEnabled: false,
      metadata: { catalogId: 1 },
      experimental: { themes: './themes', monitors: './monitors.json', evals: './evals' },
      workflows: './workflows',
    };
    expect(PluginManifestSchema.parse(plugin)).toEqual(plugin);
    const entry = {
      ...plugin,
      source: { source: 'archive', url: 'https://example.com/plugin.zip', sha256: 'a'.repeat(64) },
      headers: { Authorization: 'placeholder' },
      headersHelper: 'get-headers',
      relevance: {},
    };
    expect(MarketplacePluginEntrySchema.parse(entry)).toEqual(entry);
    const marketplace = {
      name: 'example',
      owner: { name: 'Example' },
      plugins: [entry],
      renames: { old: 'example', removed: null },
    };
    expect(MarketplaceMetadataSchema.parse(marketplace)).toEqual(marketplace);
    expect(
      MarketplaceMetadataSchema.safeParse({ ...marketplace, renames: { old: false } }).success
    ).toBe(false);
    expect(PluginManifestSchema.safeParse({ ...plugin, defaultEnabled: 'false' }).success).toBe(
      false
    );
  });
  it('supports command plugin sources without executing the command', () => {
    const entry = {
      name: 'example',
      source: { source: 'command', command: 'get-plugin-path', mode: 'link', timeout: 120 },
    };
    expect(MarketplacePluginEntrySchema.parse(entry)).toEqual(entry);
    expect(
      MarketplacePluginEntrySchema.safeParse({
        ...entry,
        source: { ...entry.source, timeout: 601 },
      }).success
    ).toBe(false);
  });
  it('requires the documented archive and command source fields', () => {
    for (const source of [
      { source: 'archive' },
      { source: 'archive', url: 'http://example.com/plugin.zip' },
      { source: 'command' },
      { source: 'command', command: 'print    path' },
    ])
      expect(MarketplacePluginEntrySchema.safeParse({ name: 'example', source }).success).toBe(
        false
      );
  });

  it('preserves the documented agent, LSP and output-style options', () => {
    const agent = {
      name: 'example',
      description: 'Reviews application code',
      experimental: { cacheTtl: '1h' },
    };
    expect(AgentFrontmatterSchema.parse(agent)).toEqual(agent);
    expect(
      AgentFrontmatterSchema.safeParse({ ...agent, experimental: { cacheTtl: 'forever' } }).success
    ).toBe(false);
    const lsp = {
      example: {
        command: 'server',
        extensionToLanguage: { '.ts': 'typescript' },
        diagnostics: false,
        restartOnCrash: true,
      },
    };
    expect(LSPConfigSchema.parse(lsp)).toEqual(lsp);
    expect(OutputStyleFrontmatterSchema.parse({ 'force-for-plugin': true })).toEqual({
      'force-for-plugin': true,
    });
  });
  it('preserves Interrupt matchers for Claude Code and rejects unsupported handlers', () => {
    const interrupt = (handler: Record<string, unknown>) => ({
      hooks: { Interrupt: [{ matcher: 'user|system', hooks: [handler] }] },
    });
    for (const schema of [SettingsSchema, HooksConfigSchema]) {
      for (const handler of [
        { type: 'command', command: 'echo stopped' },
        { type: 'http', url: 'https://example.com/interrupt' },
        { type: 'mcp_tool', server: 'tools', tool: 'cleanup' },
      ] as const) {
        const value = interrupt(handler);
        expect(schema.parse(value)).toEqual(value);
      }
      for (const type of ['prompt', 'agent']) {
        expect(schema.safeParse(interrupt({ type, prompt: 'Cleanup' })).success).toBe(false);
      }
    }
  });

  it('validates the current settings and keeps global config keys separate', () => {
    const settings = {
      allowMobileSimulatorToolsOutsideSandbox: false,
      allowNestedModelAccessUnderForceLogin: false,
      customHeadersHelper: '/opt/example/headers',
      desktopMcpServersListScope: 'code',
      precomputeCompactionEnabled: false,
      sandbox: { allowNewRepositories: false, credentials: { preset: 'standard' } },
    };
    expect(SettingsSchema.parse({ ...settings, showNotificationPreviews: false })).toEqual(
      settings
    );
    for (const invalid of [
      { allowMobileSimulatorToolsOutsideSandbox: 'true' },
      { allowNestedModelAccessUnderForceLogin: 1 },
      { customHeadersHelper: [] },
      { desktopMcpServersListScope: 'chat' },
      { precomputeCompactionEnabled: 0 },
      { sandbox: { allowNewRepositories: 'true' } },
      { sandbox: { credentials: { preset: 'default' } } },
    ])
      expect(SettingsSchema.safeParse(invalid).success).toBe(false);
  });

  it('requires an issuer or both endpoints and scopes for an access token', () => {
    const issuer = { clientId: 'example', issuer: 'https://id.example.com' };
    const endpoints = {
      clientId: 'example',
      authorizationUrl: 'https://id.example.com/authorize',
      tokenUrl: 'https://id.example.com/token',
      bearerTokenType: 'access_token',
      scopes: 'openid profile',
      resource: 'https://gateway.example.com',
      appendOfflineAccess: false,
      redirectHost: 'localhost',
      redirectPort: 4500,
    };
    for (const inferenceIdpOidc of [issuer, endpoints]) {
      expect(SettingsSchema.parse({ inferenceIdpOidc })).toEqual({ inferenceIdpOidc });
    }
    for (const inferenceIdpOidc of [
      { issuer: issuer.issuer },
      { ...issuer, issuer: 'bad' },
      { ...endpoints, tokenUrl: undefined },
      { ...endpoints, scopes: ' ' },
      { ...issuer, redirectHost: 'external.example.com' },
      { ...issuer, bearerTokenType: 'api_key' },
    ])
      expect(SettingsSchema.safeParse({ inferenceIdpOidc }).success).toBe(false);
  });

  it('accepts split cache rates, legacy fallbacks and long-prompt pricing', () => {
    const base = { input: 1, output: 5, cacheRead: 0.1 };
    const split = { ...base, cacheWrite5m: 1.25, cacheWrite1h: 2 };
    const longPrompt = { ...split, abovePromptTokens: 100000 };
    const pricing = (row: object) => ({
      modelPricing: { multiplier: 10, overrides: { example: row } },
    });
    for (const row of [
      split,
      { ...base, cacheWrite: 0 },
      { ...base, cacheWrite: 1, cacheWrite1h: 2 },
      { ...split, longPrompt },
    ]) {
      expect(SettingsSchema.parse(pricing(row))).toEqual(pricing(row));
    }
    for (const row of [
      base,
      { ...base, cacheWrite5m: 1 },
      { ...split, cacheWrite5m: -1 },
      { ...split, longPrompt: base },
    ]) {
      expect(SettingsSchema.safeParse(pricing(row)).success).toBe(false);
    }
  });

  it('checks desktop SSH command fields and IDs without running the command', () => {
    const entry = {
      id: 'dev.vm-1',
      name: 'Dev box',
      command: 'example create',
      startDirectory: '~/repo',
    };
    const sshHostCommands = [entry];
    expect(SettingsSchema.parse({ sshHostCommands })).toEqual({ sshHostCommands });
    for (const fields of [
      { id: '_bad' },
      { id: 'x'.repeat(65) },
      { name: 'a\nb' },
      { name: 'x'.repeat(201) },
      { startDirectory: 'relative' },
    ]) {
      expect(SettingsSchema.safeParse({ sshHostCommands: [{ ...entry, ...fields }] }).success).toBe(
        false
      );
    }
    for (const second of [entry, { ...entry, name: 'Another box' }]) {
      expect(SettingsSchema.safeParse({ sshHostCommands: [entry, second] }).success).toBe(false);
    }
    const sshConfigs = [{ id: entry.id, name: 'Other', sshHost: 'example.com' }];
    expect(SettingsSchema.safeParse({ sshHostCommands, sshConfigs }).success).toBe(false);
  });

  it('validates nested settings values instead of silently discarding them', () => {
    const settings = {
      attribution: { sessionUrl: false },
      permissions: { blockReadsOutsideWorkingDirectories: true },
      worktree: { baseRef: 'fresh', bgIsolation: 'none' },
      strictPluginOnlyCustomization: true,
      workflowSizeGuideline: 'small',
      sandbox: {
        credentials: {
          files: [
            {
              path: '~/.token',
              mode: 'mask',
              extract: 'token=(.*)',
              onExtractNoMatch: 'deny',
              injectHosts: ['example.com'],
            },
          ],
        },
        filesystem: {
          ask: ['~/Notes', { path: '~/Reports', access: 'write', yesLasts: 'session' }],
        },
      },
    };
    expect(SettingsSchema.parse(settings)).toEqual(settings);
    for (const invalid of [
      { attribution: { sessionUrl: 'false' } },
      { worktree: { baseRef: 'default' } },
      {
        sandbox: {
          credentials: { files: [{ path: '~/.token', mode: 'mask', injectHosts: true }] },
        },
      },
      { sandbox: { filesystem: { ask: [{ path: '~/Reports', access: 'read' }] } } },
      { policyHelper: { path: '/opt/policy', timeoutMs: 500 } },
      { modelPricing: { multiplier: 10.1 } },
    ])
      expect(SettingsSchema.safeParse(invalid).success).toBe(false);
  });
});
