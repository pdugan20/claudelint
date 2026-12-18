/**
 * Schema for a Codex hooks file: `.codex/hooks.json`, the user and system `hooks.json`, and
 * the hooks files a Codex plugin bundles.
 *
 * Source: https://learn.chatgpt.com/docs/hooks ("Config shape", "MCP tool hooks", "Run hooks
 * in the background", "Hooks"), snapshotted in docs-baseline/codex-hooks.md.
 * tests/upstream/codex-hooks.test.ts checks the events against that page's event headings
 * and parses every documented JSON example.
 *
 * Codex's events and handler types differ from Claude Code's, so Codex files are never
 * checked against HooksConfigSchema.
 */

import { z } from 'zod';

/** Hook events Codex runs, in the order its hooks page documents them. */
export const CODEX_HOOK_EVENTS = [
  'SessionStart',
  'SessionEnd',
  'SubagentStart',
  'PreToolUse',
  'PermissionRequest',
  'PostToolUse',
  'PreModelRequest',
  'PostModelRequest',
  'PreCompact',
  'PostCompact',
  'UserPromptSubmit',
  'SubagentStop',
  'Stop',
  'Interrupt',
] as const;

/** Handler types Codex runs. */
export const CODEX_HOOK_TYPES = ['command', 'mcp_tool'] as const;

/** Handler types Codex parses and then skips. */
export const CODEX_SKIPPED_HOOK_TYPES = ['prompt', 'agent'] as const;

/** Events whose command hooks default to one second and allow at most three. */
export const CODEX_SHORT_TIMEOUT_EVENTS = ['SessionEnd', 'Interrupt'] as const;

const positiveSeconds = z.number().positive();

const CodexCommandHookSchema = z
  .object({
    type: z.literal('command'),
    command: z.string().min(1),
    commandWindows: z.string().optional(),
    timeout: positiveSeconds.optional(),
    statusMessage: z.string().optional(),
    // 0 passes the hook's whole additionalContext to the model ("Large hook output").
    additionalContextLimit: z.number().int().nonnegative().optional(),
    async: z.boolean().optional(),
  })
  .passthrough();

const CodexMcpToolHookSchema = z
  .object({
    type: z.literal('mcp_tool'),
    server: z.string().min(1),
    tool: z.string().min(1),
    input: z.record(z.string(), z.unknown()).optional(),
    timeout: positiveSeconds.optional(),
    statusMessage: z.string().optional(),
  })
  .passthrough();

/** Prompt and agent handlers parse, but Codex skips them. */
const CodexSkippedHookSchema = z.object({ type: z.enum(CODEX_SKIPPED_HOOK_TYPES) }).passthrough();

export const CodexHookHandlerSchema = z.discriminatedUnion('type', [
  CodexCommandHookSchema,
  CodexMcpToolHookSchema,
  CodexSkippedHookSchema,
]);

export const CodexHookMatcherGroupSchema = z
  .object({
    matcher: z.string().optional(),
    hooks: z.array(CodexHookHandlerSchema),
  })
  .passthrough();

/** A Codex hooks.json. Event names are checked by hooks-invalid-event. */
export const CodexHooksConfigSchema = z
  .object({
    description: z.string().optional(),
    hooks: z.record(z.string(), z.array(CodexHookMatcherGroupSchema)),
  })
  .passthrough();

export type CodexHooksConfig = z.infer<typeof CodexHooksConfigSchema>;
