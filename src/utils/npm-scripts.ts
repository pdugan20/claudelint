import { existsSync, readFileSync } from 'fs';
import { dirname, join } from 'path';

/**
 * Walk up from startDir to find the nearest package.json.
 * Returns parsed scripts object or null.
 */
export function findPackageScripts(
  startDir: string,
  dependsOn?: (path: string) => void
): Record<string, string> | null {
  let dir = startDir;
  const root = '/';

  while (dir !== root) {
    const pkgPath = join(dir, 'package.json');
    dependsOn?.(pkgPath);
    if (existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8')) as {
          scripts?: Record<string, string>;
        };
        return pkg.scripts ?? {};
      } catch {
        return null;
      }
    }
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

/** Whether a line of shell or prose runs cd, so later commands run in another folder. */
export function changesDirectory(line: string): boolean {
  return /(?:^|[`;&|(])\s*(?:\$\s+)?cd\s+\S/.test(line);
}

/**
 * Extract `npm run <script>` references with line numbers from markdown.
 * Skips references inside code block comments (lines starting with #).
 */
export function extractNpmRunReferences(content: string): Array<{ script: string; line: number }> {
  const lines = content.split('\n');
  const refs: Array<{ script: string; line: number }> = [];
  // Selectors change the package being addressed; the nearest package cannot validate them.
  const selectors =
    /^(?:--(?:filter|filter-prod|workspace|workspaces|prefix|dir|recursive|global)|-[wCrg])(?:=|$)/;
  const booleans = new Set([
    '--silent',
    '-s',
    '--if-present',
    '--ignore-scripts',
    '--foreground-scripts',
    '--color',
    '--no-color',
    '--no-bail',
    '--parallel',
    '--stream',
    '--aggregate-output',
    '--sequential',
  ]);
  const values = new Set(['--loglevel', '--script-shell', '--reporter', '--workspace-concurrency']);

  // After a cd, the script belongs to another package until the code block ends.
  let isElsewhere = false;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(?:`{3}|~{3})/.test(lines[i])) isElsewhere = false;
    if (/^\s*#/.test(lines[i])) continue;
    if (changesDirectory(lines[i])) {
      isElsewhere = /^\s*(?:\$\s+)?cd\s/.test(lines[i]);
      continue;
    }
    if (isElsewhere) continue;
    for (const match of lines[i].matchAll(/(?:^|[\s`;&|])(?:npm|pnpm)(?=\s)/g)) {
      const tail = lines[i].slice(match.index + match[0].length).split(/[`;&|#]/, 1)[0];
      const tokens = (tail.match(/"[^"\n]*"|'[^'\n]*'|[^\s]+/g) ?? []).map((token) =>
        token.replace(/^(['"])(.*)\1$/, '$2')
      );
      if (tokens.some((token) => selectors.test(token) || token === '--if-present')) continue;
      let hasRun = false;
      for (let j = 0; j < tokens.length; j++) {
        const token = tokens[j];
        if (!hasRun && (token === 'run' || token === 'run-script')) {
          hasRun = true;
        } else if (booleans.has(token)) {
          continue;
        } else if (values.has(token.split('=')[0])) {
          if (!token.includes('=')) j++;
        } else if (token === '--' && hasRun) {
          const script = tokens[j + 1];
          if (script && /^[\w:.-]+$/.test(script)) refs.push({ script, line: i + 1 });
          break;
        } else {
          // Unknown flags or dynamic script selectors cannot be resolved safely.
          if (hasRun && /^[\w][\w:.-]*$/.test(token)) refs.push({ script: token, line: i + 1 });
          break;
        }
      }
    }
  }

  return refs;
}
