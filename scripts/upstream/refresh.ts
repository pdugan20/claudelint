/**
 * Refreshes the committed upstream docs baseline.
 *
 * Network-bound: runs weekly via cron and on demand. The conformance check
 * (scripts/check/upstream.ts) reads the baseline this produces and is fully offline.
 */

import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'fs';
import { join } from 'path';
import {
  DOCS_SOURCES,
  WATCHLIST,
  type DocsSource,
  type DocsSourceId,
  type WatchEntry,
} from '../../src/upstream/watchlist';
import { extract } from './extract';
import { log } from '../util/logger';

const BASELINE_DIR = join(__dirname, '../../docs-baseline');

/** Strip volatile artifacts so diffs reflect real content change, not rendering noise. */
export function normalize(markdown: string): string {
  return (
    markdown
      // agentskills.io prepends site-search instructions for agents as frontmatter.
      .replace(/^---\nagent:\n[\s\S]*?\n---\n+/, '')
      .replace(/^>.*Documentation Index[\s\S]*?(?=\n#)/, '')
      // learn.chatgpt.com and developers.openai.com repeat a pointer to their page index.
      .replace(/^> For the complete documentation index, see \[llms\.txt\][^\n]*\n+/m, '')
      .replace(/^(```[^\n]*?)\s+theme=\{null\}/gm, '$1')
      .split('\n')
      .map((line) => line.replace(/\s+$/, ''))
      .join('\n')
      .trim()
  );
}

/**
 * New-page detection is the core mechanism of this system - if an llms.txt reshapes its
 * URL format and the page pattern stops matching, silently returning [] would overwrite
 * _index.json with an empty page list and permanently kill the [NEW PAGE] signal with no
 * error. Fail loudly instead: fix the parser, do not lower the source's minIndexPages.
 */
/** Pages referenced by a docs index. A new page here is itself a finding. */
export function parseIndex(
  llmsTxt: string,
  source: DocsSource = DOCS_SOURCES['claude-code']
): string[] {
  const slugs = new Set<string>();
  for (const match of llmsTxt.matchAll(new RegExp(source.pagePattern))) {
    slugs.add(match[1].trim());
  }
  const pages = [...slugs].sort();
  if (pages.length < source.minIndexPages) {
    throw new Error(
      `Index parser guard tripped: parseIndex yielded ${pages.length} pages, expected >= ${source.minIndexPages} ` +
        `for ${source.id}. Its llms.txt likely changed format. Fix the source's pagePattern - do not lower ` +
        `minIndexPages to make this pass.`
    );
  }
  return pages;
}

/** The identifier a watched page has in its source's index. */
export function indexPageOf(entry: WatchEntry): string {
  if (entry.indexPage) {
    return entry.indexPage;
  }
  return entry.url.replace('https://code.claude.com/docs/en/', '').replace(/\.md$/, '');
}

export type PageIndex = Partial<Record<DocsSourceId, string[]>>;

/**
 * Read _index.json. Before Codex and the open specifications were watched it held only
 * Claude Code's pages, as `{ "pages": [...] }`.
 */
export function readPageIndex(raw: string): PageIndex {
  const parsed = JSON.parse(raw) as { pages?: string[]; sources?: PageIndex };
  if (parsed.sources) {
    return parsed.sources;
  }
  return parsed.pages ? { 'claude-code': parsed.pages } : {};
}

/**
 * Sources named with `--source a,b`, or every source when the flag is absent. Refreshing
 * one source leaves the other sources' snapshots and index entries untouched.
 */
export function selectedSources(argv: string[]): DocsSourceId[] {
  const flag = argv.findIndex((arg) => arg === '--source' || arg.startsWith('--source='));
  if (flag === -1) {
    return Object.keys(DOCS_SOURCES) as DocsSourceId[];
  }
  const value = argv[flag].includes('=') ? argv[flag].split('=')[1] : argv[flag + 1];
  const ids = (value ?? '').split(',').filter(Boolean);
  const unknown = ids.filter((id) => !(id in DOCS_SOURCES));
  if (!ids.length || unknown.length) {
    throw new Error(
      `--source expects a comma-separated list of: ${Object.keys(DOCS_SOURCES).join(', ')}`
    );
  }
  return ids as DocsSourceId[];
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Fetch failed: ${url} returned HTTP ${res.status}`);
  }
  return res.text();
}

async function main(): Promise<void> {
  mkdirSync(BASELINE_DIR, { recursive: true });
  const sources = selectedSources(process.argv.slice(2));

  const indexPath = join(BASELINE_DIR, '_index.json');
  const previous: PageIndex = existsSync(indexPath)
    ? readPageIndex(readFileSync(indexPath, 'utf8'))
    : {};
  const next: PageIndex = { ...previous };

  for (const id of sources) {
    const source = DOCS_SOURCES[id];
    const pages = parseIndex(await fetchText(source.indexUrl), source);
    const before = previous[id];
    const watched = new Set(WATCHLIST.filter((e) => e.source === id).map(indexPageOf));

    // A source seen for the first time would report every page as new. Record it instead.
    if (!before) {
      log.info(`[NEW SOURCE] ${id} (${pages.length} pages recorded)`);
    } else {
      for (const page of pages.filter((p) => !before.includes(p))) {
        const flag = watched.has(page) ? '' : ' (NOT WATCHED - consider adding to watchlist)';
        log.info(`[NEW PAGE] ${id}: ${page}${flag}`);
      }
      for (const page of before.filter((p) => !pages.includes(p))) {
        log.info(`[REMOVED PAGE] ${id}: ${page}`);
      }
    }
    next[id] = pages;
  }

  for (const entry of WATCHLIST.filter((e) => sources.includes(e.source))) {
    const markdown = normalize(await fetchText(entry.url));
    writeFileSync(join(BASELINE_DIR, `${entry.id}.md`), `${markdown}\n`);
    log.info(`[OK] ${entry.id} (${markdown.length} bytes)`);
  }

  // Throws if any page yields fewer than its minFacts, so a refresh cannot commit a
  // baseline whose extractor has silently stopped finding things.
  const facts = extract(BASELINE_DIR);
  writeFileSync(join(BASELINE_DIR, 'facts.json'), `${JSON.stringify(facts, null, 2)}\n`);
  log.info(`[OK] facts.json (${Object.keys(facts).length} pages)`);

  // Persisted last, after every fetch and guard has succeeded. A failed run must leave
  // the previous index intact so the [NEW PAGE] signal survives to the next run instead
  // of being silently consumed - writing it earlier cost us a real signal when the
  // `memory` page's guard tripped mid-run and the pages had already been recorded as seen.
  const ordered = Object.fromEntries(
    (Object.keys(DOCS_SOURCES) as DocsSourceId[])
      .filter((id) => next[id])
      .map((id) => [id, next[id]])
  );
  writeFileSync(indexPath, `${JSON.stringify({ sources: ordered }, null, 2)}\n`);
}

if (require.main === module) {
  main().catch((err: Error) => {
    log.bracket.error(err.message);
    process.exit(1);
  });
}
