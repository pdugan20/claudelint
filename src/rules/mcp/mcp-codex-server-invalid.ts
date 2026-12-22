/**
 * Rule: mcp-codex-server-invalid
 *
 * Validates the MCP servers in a Codex .codex/config.toml: value types, the transport each
 * server uses, and settings that only apply to the other transport.
 *
 * Source: https://learn.chatgpt.com/docs/config-file/config-reference (mcp_servers.<id>.*).
 */

import { Rule, RuleContext } from '../../types/rule';
import { parse as parseToml } from 'smol-toml';
import { isObject } from '../../utils/type-guards';
import {
  CODEX_MCP_HTTP_KEYS,
  CODEX_MCP_STDIO_KEYS,
  CodexMcpServerSchema,
  isCodexConfigPath,
} from '../../schemas/codex-config.schema';

export const rule: Rule = {
  meta: {
    id: 'mcp-codex-server-invalid',
    name: 'MCP Codex Server Invalid',
    description: 'Codex MCP servers must use valid settings for a single transport',
    category: 'MCP',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.15.0',
    docUrl: 'https://claudelint.com/rules/mcp/mcp-codex-server-invalid',
    docs: {
      recommended: true,
      summary:
        'Errors when an [mcp_servers] entry in .codex/config.toml has a value of the wrong type, both transports, or settings for the other transport.',
      rationale:
        'Codex fails to load a server whose settings have the wrong type, and ignores settings for the transport the server does not use.',
      details:
        'In `.codex/config.toml`, each `[mcp_servers.<id>]` table must use valid setting types ' +
        'and values. Stdio servers use `command`. HTTP servers use `url`. Mixing transports or ' +
        'their settings produces an error.\n\n' +
        'Codex merges user and project settings, so `enabled = true` can stand alone. An OAuth ' +
        'client secret must be nonempty. A client ID may be inherited, but an explicitly empty ' +
        'ID alongside a secret is invalid.',
      examples: {
        incorrect: [
          {
            description: 'A stdio server with an HTTP setting',
            code:
              '[mcp_servers.docs]\n' +
              'command = "npx"\n' +
              'args = ["-y", "docs-mcp"]\n' +
              'bearer_token_env_var = "DOCS_TOKEN"',
            language: 'toml',
          },
          {
            description: 'Args as a single string',
            code: '[mcp_servers.docs]\ncommand = "npx"\nargs = "-y docs-mcp"',
            language: 'toml',
          },
        ],
        correct: [
          {
            description: 'A stdio server and an HTTP server',
            code:
              '[mcp_servers.docs]\n' +
              'command = "npx"\n' +
              'args = ["-y", "docs-mcp"]\n' +
              'enabled_tools = ["search"]\n\n' +
              '[mcp_servers.figma]\n' +
              'url = "https://mcp.figma.com/mcp"\n' +
              'bearer_token_env_var = "FIGMA_OAUTH_TOKEN"',
            language: 'toml',
          },
        ],
      },
      howToFix:
        'Correct the reported value and remove settings for the other transport. For example, ' +
        'use `args` with `command` and `bearer_token_env_var` with `url`.',
      relatedRules: ['mcp-codex-server-unknown-keys', 'mcp-invalid-transport'],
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
      return; // Reported as a TOML syntax error by the validator.
    }
    if (!isObject(config) || config.mcp_servers === undefined) {
      return;
    }
    if (!isObject(config.mcp_servers)) {
      context.report({ message: 'mcp_servers must be a table of servers' });
      return;
    }

    for (const [id, server] of Object.entries(config.mcp_servers)) {
      const where = `mcp_servers.${id}`;
      if (!isObject(server)) {
        context.report({ message: `${where} must be a table` });
        continue;
      }
      const result = CodexMcpServerSchema.safeParse(server);
      if (!result.success) {
        for (const issue of result.error.issues) {
          context.report({ message: `${where}.${issue.path.join('.')}: ${issue.message}` });
        }
      }

      const stdio = server.command !== undefined;
      const http = server.url !== undefined;
      // A project config can set only some settings, such as enabled = true, for a server
      // defined in the user's config.toml. Codex merges the layers, so a server here doesn't
      // need its own command or url.
      if (stdio && http) {
        context.report({ message: `${where} sets both "command" and "url". Keep one` });
      } else if (stdio || http) {
        const others = stdio ? CODEX_MCP_HTTP_KEYS : CODEX_MCP_STDIO_KEYS;
        for (const key of others) {
          if (server[key] !== undefined) {
            context.report({
              message: stdio
                ? `${where}.${key} only applies to HTTP servers, which set "url"`
                : `${where}.${key} only applies to stdio servers, which set "command"`,
            });
          }
        }
      }

      const oauth = server.oauth;
      // The client ID can come from the user's config.toml, so only an empty one is wrong.
      if (isObject(oauth) && oauth.client_secret !== undefined) {
        if (oauth.client_secret === '') {
          context.report({ message: `${where}.oauth.client_secret must not be empty` });
        }
        if (oauth.client_id === '') {
          context.report({
            message: `${where}.oauth.client_id must not be empty when a client_secret is set`,
          });
        }
      }
    }
  },
};
