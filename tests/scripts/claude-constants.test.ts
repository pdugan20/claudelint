import { execFileSync } from 'node:child_process';
import { verifyConstants } from '../../scripts/verify/claude-constants';
import { log } from '../../scripts/util/logger';

// The release check is live. The test suite must never call a signed-in CLI.
jest.mock('node:child_process', () => ({ execFileSync: jest.fn() }));
const run = jest.mocked(execFileSync);
const init = { type: 'system', subtype: 'init', tools: ['Bash', 'Read'] };
const result = {
  type: 'result',
  subtype: 'success',
  is_error: false,
  result: 'sonnet\nopus\nhaiku\nfable',
};

function respond(...events: unknown[]) {
  run.mockReturnValueOnce(events.map((event) => JSON.stringify(event)).join('\r\n') + '\n');
}

beforeEach(() => {
  run.mockReset();
  jest.spyOn(log, 'info').mockImplementation(() => {});
  jest.spyOn(log, 'pass').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

it('checks both sets in one isolated session even with hundreds of MCP tools', () => {
  const tools = ['Read', 'Task', 'McpTaskCheck', 'SavePlugin', 'propose_skills'];
  const mcp = Array.from({ length: 703 }, (_, index) => `mcp__server__tool${index}`);
  respond(
    { type: 'system', subtype: 'hook_started' },
    { ...init, tools: [...tools, ...mcp] },
    { type: 'assistant', message: 'Ignore this answer' },
    result
  );
  verifyConstants();
  expect(run).toHaveBeenCalledTimes(1);
  expect(run).toHaveBeenCalledWith(
    'claude',
    expect.arrayContaining([
      '--safe-mode',
      '--strict-mcp-config',
      '--no-session-persistence',
      '--output-format',
      'stream-json',
      '--verbose',
    ]),
    expect.objectContaining({ timeout: 30_000 })
  );
  expect(log.pass).toHaveBeenCalledWith(expect.stringContaining('5 live tools'));
  expect(log.pass).toHaveBeenCalledWith(expect.stringContaining('including inherit'));
});

it('reads tool names from init even when the response contains no tool names', () => {
  respond(init, { ...result, result: 'OK' });
  verifyConstants('tools');
  expect(log.pass).toHaveBeenCalledTimes(1);
});

it('reports unfamiliar built-ins including names the old text parser skipped', () => {
  respond({ ...init, tools: ['Read', 'new_tool2', 'mcp__private__name'] }, result);
  expect(() => verifyConstants()).toThrow('Unrecognized Claude Code tools: new_tool2.');
});

it('still detects missing aliases and unexpected aliases in a models-only check', () => {
  respond(init, { ...result, result: 'sonnet\nopus\nhaiku\nnew-model' });
  expect(() => verifyConstants('models')).toThrow(/new-model.*fable/);
});

it.each([
  ['missing initialization', [result]],
  ['duplicate initialization', [init, init, result]],
  ['no built-ins', [{ ...init, tools: ['mcp__server__name'] }, result]],
  ['malformed inventory', [{ ...init, tools: ['Read', null] }, result]],
  ['truncated session', [init]],
  ['failed turn', [init, { ...result, is_error: true }]],
  ['API error', [init, { ...result, subtype: 'error_during_execution' }]],
  ['multiple results', [init, { ...result, is_error: true }, result]],
  ['empty result', [init, { ...result, result: ' ' }]],
] as const)('rejects a %s', (_label, events) => {
  respond(...events);
  expect(() => verifyConstants('tools')).toThrow();
  expect(log.pass).not.toHaveBeenCalled();
});

it('does not echo session data from malformed output', () => {
  run.mockReturnValueOnce('private session data');
  expect(() => verifyConstants()).toThrow(/^Invalid Claude Code event stream\.$/);
});

it.each([
  ['ENOENT', 'not found'],
  ['ETIMEDOUT', 'timed out'],
  [1, 'claude auth status'],
])('fails on a CLI error (%s)', (code, message) => {
  run.mockImplementationOnce(() => {
    throw Object.assign(new Error('private account details'), { code });
  });
  expect(() => verifyConstants()).toThrow(message as string);
  expect(log.pass).not.toHaveBeenCalled();
});
