/**
 * Tests for mcp-codex-server-invalid
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/mcp/mcp-codex-server-invalid';

const ruleTester = new ClaudeLintRuleTester();
const filePath = '/p/.codex/config.toml';

describe('mcp-codex-server-invalid', () => {
  it('accepts stdio and HTTP servers from the reference, and other files', async () => {
    await ruleTester.run('mcp-codex-server-invalid', rule, {
      valid: [
        {
          filePath,
          content: [
            'model = "gpt-5.5"',
            '',
            '[mcp_servers.docs]',
            'command = "npx"',
            'args = ["-y", "docs-mcp"]',
            'env = { DOCS_ROOT = "./docs" }',
            'env_vars = ["HOME", { name = "TOKEN", source = "remote" }]',
            'cwd = "./tools"',
            'enabled_tools = ["search"]',
            'startup_timeout_sec = 20',
            'default_tools_approval_mode = "prompt"',
            '',
            '[mcp_servers.docs.tools.search]',
            'approval_mode = "auto"',
            'output_token_limit = 4000',
            '',
            '[mcp_servers.figma]',
            'url = "https://mcp.figma.com/mcp"',
            'auth = "oauth"',
            'bearer_token_env_var = "FIGMA_OAUTH_TOKEN"',
            'http_headers = { "X-Team" = "design" }',
            'scopes = ["read"]',
            'oauth = { client_id = "abc", client_secret = "def", callback_port = 5555 }',
            'omit_tools_from = ["code_mode"]',
          ].join('\n'),
        },
        { filePath, content: 'model = "gpt-5.5"\n' },
        // A project layer switching on a server defined in the user's config.toml.
        { filePath, content: '[mcp_servers.mobilebuildmcp]\nenabled = true\n' },
        // A client secret for a client ID set in the user's config.toml.
        {
          filePath,
          content: '[mcp_servers.figma.oauth]\nclient_secret = "secret"\n',
        },
        { filePath: '/p/config.toml', content: '[mcp_servers.x]\nargs = 5\n' },
      ],
      invalid: [],
    });
  });

  it('reports each kind of mistake once', async () => {
    await ruleTester.run('mcp-codex-server-invalid', rule, {
      valid: [],
      invalid: [
        {
          filePath,
          content: '[mcp_servers.docs]\ncommand = "npx"\nargs = "-y docs-mcp"\n',
          errors: [{ message: 'mcp_servers.docs.args:' }],
        },
        {
          filePath,
          content: '[mcp_servers.figma]\nurl = "https://x"\nauth = "token"\n',
          errors: [{ message: 'mcp_servers.figma.auth:' }],
        },
        {
          filePath,
          content: '[mcp_servers.docs]\ncommand = "npx"\nurl = "https://x"\n',
          errors: [{ message: 'sets both "command" and "url"' }],
        },
        {
          filePath,
          content: '[mcp_servers.docs]\ncommand = "npx"\nbearer_token_env_var = "T"\n',
          errors: [
            { message: 'mcp_servers.docs.bearer_token_env_var only applies to HTTP servers' },
          ],
        },
        {
          filePath,
          content: '[mcp_servers.figma]\nurl = "https://x"\nargs = ["a"]\n',
          errors: [{ message: 'mcp_servers.figma.args only applies to stdio servers' }],
        },
        {
          filePath,
          content:
            '[mcp_servers.figma]\nurl = "https://x"\noauth = { client_id = "", client_secret = "" }\n',
          errors: [
            { message: 'mcp_servers.figma.oauth.client_secret must not be empty' },
            { message: 'oauth.client_id must not be empty when a client_secret is set' },
          ],
        },
        {
          filePath,
          content: 'mcp_servers = "docs"\n',
          errors: [{ message: 'mcp_servers must be a table of servers' }],
        },
      ],
    });
  });
});
