/**
 * Schema for the MCP servers in a Codex config.toml: each `[mcp_servers.<id>]` table.
 *
 * Source: https://learn.chatgpt.com/docs/config-file/config-reference (the `mcp_servers.<id>.*`
 * keys), snapshotted in docs-baseline/codex-config-reference.md.
 * tests/upstream/codex-config-keys.test.ts checks the modeled keys against that page in both
 * directions.
 *
 * Unknown keys are stripped here and reported by mcp-codex-server-unknown-keys.
 */

import { z } from 'zod';

const ApprovalMode = z.enum(['auto', 'prompt', 'writes', 'approve']);
const positiveInt = z.number().int().positive();

export const CodexMcpServerSchema = z.object({
  // stdio servers
  command: z.string().optional(),
  args: z.array(z.string()).optional(),
  env: z.record(z.string(), z.string()).optional(),
  env_vars: z
    .array(
      z.union([
        z.string(),
        z.object({ name: z.string(), source: z.enum(['local', 'remote']).optional() }).strict(),
      ])
    )
    .optional(),
  cwd: z.string().optional(),
  // streamable HTTP servers
  url: z.string().optional(),
  auth: z.enum(['oauth', 'chatgpt']).optional(),
  oauth: z
    .object({
      client_id: z.string().optional(),
      client_secret: z.string().optional(),
      callback_url: z.string().optional(),
      callback_port: positiveInt.optional(),
    })
    .optional(),
  bearer_token_env_var: z.string().optional(),
  http_headers: z.record(z.string(), z.string()).optional(),
  http_headers_helper: z.string().optional(),
  env_http_headers: z.record(z.string(), z.string()).optional(),
  scopes: z.array(z.string()).optional(),
  oauth_resource: z.string().optional(),
  // every server
  enabled: z.boolean().optional(),
  required: z.boolean().optional(),
  startup_readiness: z.enum(['connection', 'catalog']).optional(),
  startup_timeout_sec: z.number().positive().optional(),
  startup_timeout_ms: z.number().positive().optional(),
  tool_timeout_sec: z.number().positive().optional(),
  enabled_tools: z.array(z.string()).optional(),
  disabled_tools: z.array(z.string()).optional(),
  supports_parallel_tool_calls: z.boolean().optional(),
  tool_input_schema_max_bytes: positiveInt.optional(),
  omit_tools_from: z.array(z.enum(['direct', 'deferred', 'code_mode'])).optional(),
  default_tools_approval_mode: ApprovalMode.optional(),
  tools: z
    .record(
      z.string(),
      z.object({
        approval_mode: ApprovalMode.optional(),
        output_token_limit: positiveInt.optional(),
      })
    )
    .optional(),
  environment_id: z.string().optional(),
});

export type CodexMcpServer = z.infer<typeof CodexMcpServerSchema>;

/** Keys that only stdio servers (with `command`) use. */
export const CODEX_MCP_STDIO_KEYS = ['args', 'env', 'env_vars', 'cwd'] as const;

/** Keys that only streamable HTTP servers (with `url`) use. */
export const CODEX_MCP_HTTP_KEYS = [
  'auth',
  'oauth',
  'bearer_token_env_var',
  'http_headers',
  'http_headers_helper',
  'env_http_headers',
  'scopes',
  'oauth_resource',
] as const;

/** Whether a path is a Codex config file (`.codex/config.toml`). */
export function isCodexConfigPath(filePath: string): boolean {
  return /(^|[\\/])\.codex[\\/]config\.toml$/.test(filePath);
}
