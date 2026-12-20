/** Signed-in release checks. One session supplies the tool inventory and model aliases. */
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { z } from 'zod';
import { VALID_MODELS, VALID_TOOLS } from '../../src/schemas/constants';
import {
  assertMinDocumentedTools,
  documentedToolNames,
  KNOWN_TOOL_EXTENSIONS,
  loadToolsDoc,
} from '../upstream/tool-names';
import { log } from '../util/logger';

const modelPrompt =
  'Without using any tools, list the model aliases accepted by the model parameter of your Agent (Task) tool. ' +
  'Reply with only the exact aliases, one per line. Omit full model IDs and explanations.';
const timeout = 30_000;

function queryClaude(toolsOnly: boolean): string {
  try {
    return execFileSync(
      'claude',
      [
        '-p',
        toolsOnly ? 'Reply only with OK, without using any tools.' : modelPrompt,
        '--safe-mode',
        '--strict-mcp-config',
        '--no-session-persistence',
        '--permission-mode',
        'dontAsk',
        '--output-format',
        'stream-json',
        '--verbose',
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout }
    );
  } catch (error) {
    // Avoid printing the raw session, which can contain private account and MCP details.
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') throw new Error('Claude Code CLI not found on PATH.');
    if (code === 'ETIMEDOUT') throw new Error(`Claude Code timed out after ${timeout / 1000}s.`);
    throw new Error(
      'Claude Code query failed. Check claude auth status and the installed CLI version.'
    );
  }
}

// An init event can arrive before an authentication or API error. Require a completed turn.
function parseSession(output: string): { tools: string[]; answer: string } {
  const envelope = z.object({ type: z.string(), subtype: z.string().optional() }).passthrough();
  const events = output
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => {
      try {
        return envelope.parse(JSON.parse(line));
      } catch {
        throw new Error('Invalid Claude Code event stream.');
      }
    });
  const starts = events.filter((event) => event.type === 'system' && event.subtype === 'init');
  const inventory = z.array(z.string().min(1)).safeParse(starts[0]?.tools);
  const result = z.object({
    type: z.literal('result'),
    subtype: z.literal('success'),
    is_error: z.literal(false),
    result: z.string().trim().min(1),
  });
  const end = result.safeParse(events.at(-1));
  if (starts.length !== 1 || !inventory.success)
    throw new Error('Invalid Claude Code tool inventory.');
  if (!end.success || events.filter((event) => event.type === 'result').length !== 1) {
    throw new Error('Expected a single successful Claude Code result.');
  }
  const tools = inventory.data.filter((name) => !name.startsWith('mcp__'));
  if (!tools.length) throw new Error('Claude Code reported no built-in tools.');
  return { tools: [...new Set(tools)], answer: end.data.result };
}

function checkNames(kind: string, expected: Set<string>, modeled: readonly string[]): void {
  const known = new Set(modeled);
  const missing = [...expected].filter((name) => !known.has(name));
  const extra = modeled.filter((name) => !expected.has(name));
  if (missing.length || extra.length) {
    throw new Error(
      [
        `${kind} mismatch.`,
        missing.length && `Missing from claudelint: ${missing.join(', ')}.`,
        extra.length && `Unexpected in claudelint: ${extra.join(', ')}.`,
      ]
        .filter(Boolean)
        .join(' ')
    );
  }
}

function checkTools(tools: string[]): void {
  // A session exposes only a subset of the tool table. Keep the reverse check
  // against the full baseline so a platform-specific omission is not a removal.
  const doc = loadToolsDoc(join(__dirname, '../../docs-baseline'));
  const documented = documentedToolNames(doc);
  assertMinDocumentedTools(documented.length);
  const supported = new Set([...documented, ...Object.keys(KNOWN_TOOL_EXTENSIONS)]);
  checkNames('Documented tools and extensions', supported, VALID_TOOLS);
  const unknown = tools.filter((tool) => !supported.has(tool));
  if (unknown.length) throw new Error(`Unrecognized Claude Code tools: ${unknown.join(', ')}.`);
  log.pass(`Matched ${tools.length} live tools and ${documented.length} documented tools.`);
}

function checkModels(answer: string): void {
  const aliases = answer
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (aliases.some((name) => !/^[a-z][a-z0-9-]*$/.test(name))) {
    throw new Error('Expected one Claude Code model alias per line.');
  }
  // Agent invocations accept aliases. Frontmatter also accepts inherit.
  checkNames('Model aliases', new Set([...aliases, 'inherit']), VALID_MODELS);
  log.pass(`Matched ${VALID_MODELS.length} model values including inherit.`);
}

export function verifyConstants(scope = 'all'): void {
  if (!['tools', 'models', 'all'].includes(scope))
    throw new Error('Expected tools, models or all.');
  log.info('Querying Claude Code without configured MCP servers...');
  const { tools, answer } = parseSession(queryClaude(scope === 'tools'));
  if (scope !== 'models') checkTools(tools);
  if (scope !== 'tools') checkModels(answer);
}

if (require.main === module) {
  try {
    verifyConstants(process.argv[2]);
  } catch (error) {
    log.bracket.error(error instanceof Error ? error.message : String(error));
    log.dim('See Verifying Constants in CONTRIBUTING.md before releasing.');
    process.exitCode = 1;
  }
}
