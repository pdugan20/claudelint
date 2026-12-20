/**
 * Rule: mcp-http-empty-url
 *
 * Validates that HTTP transport has a non-empty URL.
 */

import { Rule } from '../../types/rule';
import { mcpServerUrls, mcpServersMissingUrl } from '../../utils/validators/mcp-url';

export const rule: Rule = {
  meta: {
    id: 'mcp-http-empty-url',
    name: 'MCP HTTP Empty URL',
    description: 'MCP HTTP transport URL cannot be empty',
    category: 'MCP',
    severity: 'error',
    fixable: false,
    deprecated: false,
    since: '0.2.0',
    docUrl: 'https://claudelint.com/rules/mcp/mcp-http-empty-url',
    docs: {
      recommended: true,
      summary: 'Ensures that MCP HTTP transport servers have a non-empty URL.',
      rationale:
        'A blank URL prevents Claude Code from connecting to the MCP server, causing silent failures at runtime.',
      details:
        'Servers with type "http" or "streamable-http" need a non-empty url field. Claude Code ' +
        'uses that URL to connect to the remote MCP server.',
      examples: {
        incorrect: [
          {
            description: 'HTTP server with an empty URL string',
            code: '{\n  "mcpServers": {\n    "remote": {\n      "type": "http",\n      "url": ""\n    }\n  }\n}',
            language: 'json',
          },
          {
            description: 'HTTP server with the url field missing entirely',
            code: '{\n  "mcpServers": {\n    "remote": {\n      "type": "http"\n    }\n  }\n}',
            language: 'json',
          },
        ],
        correct: [
          {
            description: 'HTTP server with a valid URL',
            code: '{\n  "mcpServers": {\n    "remote": {\n      "type": "http",\n      "url": "https://mcp.example.com/api"\n    }\n  }\n}',
            language: 'json',
          },
        ],
      },
      howToFix:
        'Add a non-empty url field to the MCP server configuration. The URL should be a fully ' +
        'qualified address including the scheme (http:// or https://).',
      relatedRules: ['mcp-http-invalid-url'],
    },
  },

  validate: (context) => {
    for (const _ of mcpServersMissingUrl(context, 'http')) {
      context.report({ message: 'MCP HTTP transport URL cannot be empty' });
    }
    for (const { url } of mcpServerUrls(context, 'http')) {
      if (url.trim().length === 0) {
        context.report({ message: 'MCP HTTP transport URL cannot be empty' });
      }
    }
  },
};
