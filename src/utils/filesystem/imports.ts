import { stat } from 'fs/promises';
import { homedir } from 'os';
import { dirname, relative, resolve, sep } from 'path';
import type { RuleContext } from '../../types/rule';
import { extractImportsWithLineNumbers, Import } from '../formats/markdown';
import { readFileContent } from './files';

/** Claude Code follows at most four imports from an instruction file. */
export const MAX_IMPORT_HOPS = 4;

export function resolveImportPath(file: string, path: string): string {
  return path.startsWith('~/') ? resolve(homedir(), path.slice(2)) : resolve(dirname(file), path);
}

interface ImportEdge {
  from: string;
  target: string;
  path: string;
  depth: number;
  circular: boolean;
  issue: (message: string) => { message: string; line: number };
}

/**
 * Traverse imports of one linted file. Nested diagnostics point to the import in that
 * file for inline suppression, and identify the precise nested source in the message.
 * A depth check may need to revisit a shared file through a longer chain. Reuse its
 * parsed imports, and keep active ancestors distinct from finished files.
 */
export async function walkImports(
  context: RuleContext,
  visit: (edge: ImportEdge) => void,
  options: { ignore?: (file: string) => boolean; maxDepth?: number } = {}
): Promise<void> {
  const root = resolve(context.filePath);
  const active = new Set<string>();
  const visited = new Map<string, number>();
  const imports = new Map<string, Import[]>([
    [root, extractImportsWithLineNumbers(context.fileContent)],
  ]);

  async function walk(file: string, depth: number, rootLine?: number): Promise<void> {
    const previous = visited.get(file);
    if (previous !== undefined && (options.maxDepth === undefined || depth <= previous)) return;
    visited.set(file, depth);
    let entries = imports.get(file);
    if (!entries) {
      // Separate rules diagnose missing and unreadable imports.
      const content = await readFileContent(file).catch(() => undefined);
      entries = content === undefined ? [] : extractImportsWithLineNumbers(content);
      imports.set(file, entries);
    }
    active.add(file);
    for (const { path, line } of entries) {
      const target = resolveImportPath(file, path);
      if (options.ignore?.(target)) continue;
      context.dependsOn?.(target);
      const circular = active.has(target);
      const atLimit = depth === options.maxDepth;
      if (
        atLimit &&
        (circular ||
          !(await stat(target).then(
            (info) => info.isFile(),
            () => false
          )))
      )
        continue;
      const anchor = rootLine ?? line;
      visit({
        from: file,
        target,
        path,
        depth: depth + 1,
        circular,
        issue(message) {
          if (file !== root) {
            const nested = relative(dirname(root), file).split(sep).join('/');
            message += ` (${nested}:${line})`;
          }
          return { message, line: anchor };
        },
      });
      if (!circular && !atLimit) await walk(target, depth + 1, anchor);
    }
    active.delete(file);
  }

  await walk(root, 0);
}
