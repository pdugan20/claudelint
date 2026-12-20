import { spawnSync } from 'child_process';
import { resolve } from 'path';
import { isObject } from '../../../utils/type-guards';

/** Exit 1 carries script diagnostics. Other failures belong to the tool itself. */
export function checkShellScripts(files: string[]): Map<string, string[]> {
  const problems = new Map<string, string[]>();
  if (!files.length) return problems;
  const { stdout, stderr, status, error, signal } = spawnSync(
    'shellcheck',
    ['--format=json', '--', ...files],
    {
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    }
  );
  if (error) throw new Error(`ShellCheck failed: ${error.message}`, { cause: error });
  if (status !== 0 && status !== 1) {
    throw new Error(
      `ShellCheck failed (${signal ?? 'exit ' + status}): ${stderr.trim() || stdout.trim()}`
    );
  }
  let diagnostics: unknown;
  try {
    diagnostics = JSON.parse(stdout);
  } catch (cause) {
    throw new Error(
      'ShellCheck returned invalid JSON' + (stderr.trim() ? ': ' + stderr.trim() : ''),
      { cause }
    );
  }
  if (!Array.isArray(diagnostics) || (status === 1 && !diagnostics.length)) {
    throw new Error(
      'ShellCheck returned no usable diagnostics' + (stderr.trim() ? ': ' + stderr.trim() : '')
    );
  }
  for (const item of diagnostics) {
    if (
      !isObject(item) ||
      typeof item.file !== 'string' ||
      !item.file ||
      typeof item.message !== 'string' ||
      typeof item.code !== 'number' ||
      typeof item.line !== 'number' ||
      typeof item.column !== 'number'
    ) {
      throw new Error('ShellCheck returned an invalid diagnostic');
    }
    const file = resolve(item.file);
    const messages = problems.get(file) ?? [];
    messages.push(`${file}:${item.line}:${item.column} SC${item.code} ${item.message}`);
    problems.set(file, messages);
  }
  return problems;
}
