/**
 * Rule: mcp-codex-server-unknown-keys
 *
 * Reports settings in a Codex .codex/config.toml MCP server that Codex's configuration
 * reference doesn't define.
 *
 * Source: https://learn.chatgpt.com/docs/config-file/config-reference (mcp_servers.<id>.*).
 */

import { Rule, RuleContext } from '../../types/rule';
import { parse as parseToml } from 'smol-toml';
import { isObject } from '../../utils/type-guards';
import { CodexMcpServerSchema, isCodexConfigPath } from '../../schemas/codex-config.schema';

const SERVER_KEYS = new Set(Object.keys(CodexMcpServerSchema.shape));
const OAUTH_KEYS = new Set(['client_id', 'client_secret', 'callback_url', 'callback_port']);
const TOOL_KEYS = new Set(['approval_mode', 'output_token_limit']);

export const rule: Rule = {
  meta: {
    id: 'mcp-codex-server-unknown-keys',
    name: 'MCP Codex Server Unknown Keys',
    description: 'Codex MCP server settings contain an unrecognized key',
    category: 'MCP',
    severity: 'warn',
    fixable: false,
    deprecated: false,
    since: '0.15.0',
    docUrl: 'https://claudelint.com/rules/mcp/mcp-codex-server-unknown-keys',
    docs: {
      recommended: true,
      summary:
        "Warns about settings in a .codex/config.toml MCP server that Codex's configuration reference does not define.",
      rationale:
        'A misspelled setting, or one copied from a Claude Code .mcp.json such as "headers", has no effect in Codex.',
      details:
        'Codex checks cover each `[mcp_servers.<id>]` table, its `oauth` settings and each ' +
        '`tools.<tool>` table. An unfamiliar key often comes from copying a Claude Code ' +
        'configuration. Codex uses `http_headers` for HTTP headers and infers the transport ' +
        'from `command` or `url`.',
      examples: {
        incorrect: [
          {
            description: 'Claude Code setting names in a Codex config',
            code:
              '[mcp_servers.figma]\n' +
              'type = "http"\n' +
              'url = "https://mcp.figma.com/mcp"\n' +
              'headers = { Authorization = "Bearer token" }',
            language: 'toml',
          },
        ],
        correct: [
          {
            description: "Codex's setting names",
            code:
              '[mcp_servers.figma]\n' +
              'url = "https://mcp.figma.com/mcp"\n' +
              'http_headers = { "X-Team" = "design" }',
            language: 'toml',
          },
        ],
      },
      howToFix:
        'Rename `headers` to `http_headers` and remove an explicit `type`. For other keys, ' +
        'check the Codex configuration reference.',
      relatedRules: ['mcp-codex-server-invalid'],
      furtherReading: [
        {
          title: 'Codex: Configuration reference',
          url: 'https://learn.chatgpt.com/docs/config-file/config-reference',
        },
      ],
    },
  },

  validate: (context: RuleContext) => {
    const { filePath, fileContent } = context;
    if (!isCodexConfigPath(filePath)) {
      return;
    }
    let config: unknown;
    try {
      config = parseToml(fileContent);
    } catch {
      return;
    }
    if (!isObject(config) || !isObject(config.mcp_servers)) {
      return;
    }

    const report = (path: string) =>
      context.report({ message: `Unknown MCP server setting: ${path}` });
    for (const [id, server] of Object.entries(config.mcp_servers)) {
      if (!isObject(server)) continue;
      const where = `mcp_servers.${id}`;
      for (const [key, value] of Object.entries(server)) {
        if (!SERVER_KEYS.has(key)) {
          report(`${where}.${key}`);
        } else if (key === 'oauth' && isObject(value)) {
          for (const sub of Object.keys(value)) {
            if (!OAUTH_KEYS.has(sub)) report(`${where}.oauth.${sub}`);
          }
        } else if (key === 'tools' && isObject(value)) {
          for (const [tool, settings] of Object.entries(value)) {
            if (!isObject(settings)) continue;
            for (const sub of Object.keys(settings)) {
              if (!TOOL_KEYS.has(sub)) report(`${where}.tools.${tool}.${sub}`);
            }
          }
        }
      }
    }
  },
};
