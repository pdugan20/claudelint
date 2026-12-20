import { AsyncLocalStorage } from 'async_hooks';
import { CacheSnapshot } from '../cache';
import { trackInput } from './inputs';
import { stat } from 'fs/promises';
import { homedir } from 'os';
import { basename, dirname, relative, resolve, sep } from 'path';
import type { RuleContext, RuleIssue } from '../../types/rule';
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
  error?: NodeJS.ErrnoException;
  issue: (message: string) => RuleIssue;
}

interface WalkOptions {
  ignore?: (file: string) => boolean;
  /** Look one hop beyond this limit to diagnose excessive depth. */
  maxDepth?: number;
  /** Check read errors through the last hop the reader follows. */
  checkReads?: boolean;
}

interface Document {
  imports: Import[];
  source: string;
  error?: NodeJS.ErrnoException;
}

const current = new AsyncLocalStorage<ImportDocuments>();

/** Share only reads and parsing. Each walk still owns its ancestors, depth
 * and suppression locations. A later run (including watch) starts fresh. */
export class ImportDocuments {
  private readonly files = new Map<
    string,
    { snapshot: CacheSnapshot; result: Promise<Document> }
  >();
  private readonly parsed = new Map<string, Import[]>();

  static current(): ImportDocuments {
    return current.getStore() ?? new ImportDocuments();
  }

  run<T>(check: () => T): T {
    return current.run(this, check);
  }

  parse(source: string): Import[] {
    let imports = this.parsed.get(source);
    if (!imports) {
      imports = extractImportsWithLineNumbers(source);
      this.parsed.set(source, imports);
    }
    return imports;
  }

  read(path: string): Promise<Document> {
    const file = resolve(path);
    // Even on a hit, register this path with the current validator. A
    // different package may be validating the same input after an edit.
    trackInput(file);
    const prior = this.files.get(file);
    if (prior?.snapshot.unchanged()) return prior.result;
    const snapshot = new CacheSnapshot();
    snapshot.observe(file);
    const result = readFileContent(file).then(
      (source) => ({ source, imports: this.parse(source) }),
      (error: NodeJS.ErrnoException) => ({ source: '', imports: [], error })
    );
    this.files.set(file, { snapshot, result });
    return result;
  }
}

/** Each root import has its own suppression line. */
export async function walkImports(
  context: RuleContext,
  visit: (edge: ImportEdge) => void | Promise<void>,
  options: WalkOptions = {}
): Promise<void> {
  const root = resolve(context.filePath);
  const active = new Set<string>();
  const documents = ImportDocuments.current();
  const rootDocument = {
    source: context.fileContent,
    imports: documents.parse(context.fileContent),
  };
  // Virtual content belongs only to this traversal.
  async function read(file: string): Promise<Document> {
    return file === root ? rootDocument : documents.read(file);
  }

  const finished = new Map<string, number>();
  async function walk(file: string, depth: number, rootLine?: number): Promise<boolean> {
    const previous = finished.get(file);
    if (previous !== undefined) {
      if (
        options.maxDepth !== undefined
          ? previous >= depth
          : !options.checkReads || previous <= depth
      )
        return false;
    }
    active.add(file);
    let dependsOnAncestors = false;
    for (const { path, line } of (await read(file)).imports) {
      // A second entry point can be enabled even when the first import is suppressed.
      if (file === root) finished.clear();
      const target = resolveImportPath(file, path);
      if (options.ignore?.(target)) continue;
      context.dependsOn?.(target);
      const circular = active.has(target);
      const anchor = rootLine ?? line;
      const atLimit = depth === options.maxDepth;
      if (circular) dependsOnAncestors = true;
      if (
        atLimit &&
        (circular ||
          !(await stat(target).then(
            (info) => info.isFile(),
            () => false
          )))
      )
        continue;
      const error = options.checkReads ? (await read(target)).error : undefined;
      await visit({
        from: file,
        target,
        path,
        depth: depth + 1,
        circular,
        error,
        issue(message) {
          if (file === root) return { message, line };
          const nested = relative(dirname(root), file).split(sep).join('/');
          return {
            message: `${message} (${nested}:${line})`,
            line: anchor,
            importLocation: { file, line },
          };
        },
      });
      if (circular || atLimit || error) continue;
      // Standalone instructions are validated with their own readers and directives.
      if (
        options.checkReads &&
        (depth + 1 >= MAX_IMPORT_HOPS ||
          ['CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md', 'AGENTS.override.md'].includes(
            basename(target)
          ) ||
          (target.endsWith('.md') && target.split(sep).join('/').includes('/.claude/rules/')))
      )
        continue;
      if (await walk(target, depth + 1, anchor)) dependsOnAncestors = true;
    }
    active.delete(file);
    // A back edge can become traversable under a different ancestor. Only reuse
    // a depth result when the previous traversal didn't prune such an edge.
    if (!dependsOnAncestors || options.maxDepth === undefined) finished.set(file, depth);
    return dependsOnAncestors;
  }

  await walk(root, 0);
}
