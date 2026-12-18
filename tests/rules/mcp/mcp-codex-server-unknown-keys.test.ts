/**
 * Tests for mcp-codex-server-unknown-keys
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/mcp/mcp-codex-server-unknown-keys';

const ruleTester = new ClaudeLintRuleTester();
const filePath = '/p/.codex/config.toml';

describe('mcp-codex-server-unknown-keys', () => {
  it('accepts documented settings and ignores the rest of config.toml', async () => {
    await ruleTester.run('mcp-codex-server-unknown-keys', rule, {
      valid: [
        {
          filePath,
          content: [
            'approval_policy = "on-request"',
            '[features]',
            'hooks = true',
            '[mcp_servers.figma]',
            'url = "https://mcp.figma.com/mcp"',
            'oauth = { client_id = "abc" }',
            '[mcp_servers.figma.tools.read]',
            'approval_mode = "auto"',
          ].join('\n'),
        },
      ],
      invalid: [],
    });
  });

  it('reports each unknown setting', async () => {
    await ruleTester.run('mcp-codex-server-unknown-keys', rule, {
      valid: [],
      invalid: [
        {
          filePath,
          content: '[mcp_servers.figma]\ntype = "http"\nurl = "https://x"\nheaders = { A = "b" }\n',
          errors: [
            { message: 'Unknown MCP server setting: mcp_servers.figma.type' },
            { message: 'Unknown MCP server setting: mcp_servers.figma.headers' },
          ],
        },
        {
          filePath,
          content: '[mcp_servers.figma]\nurl = "https://x"\noauth = { clientId = "a" }\n',
          errors: [{ message: 'mcp_servers.figma.oauth.clientId' }],
        },
        {
          filePath,
          content:
            '[mcp_servers.docs]\ncommand = "npx"\n[mcp_servers.docs.tools.search]\nmode = "auto"\n',
          errors: [{ message: 'mcp_servers.docs.tools.search.mode' }],
        },
      ],
    });
  });
});
