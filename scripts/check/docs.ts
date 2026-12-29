/**
 * Check what VitePress actually published, including links emitted by Vue and
 * the agent-facing version of each page. Run after npm run docs:build.
 */
import { log } from '../util/logger';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { globSync } from 'glob';
import { parseDocument, DomUtils } from 'htmlparser2';
import { markdown } from './markdown-examples';
import { getCategoryDir } from '../generators/rule-page';
import '../../dist/rules';
import '../../dist/validators';
import { RuleRegistry } from '../../dist/utils/rules/registry';
import { ValidatorRegistry } from '../../dist/utils/validators/factory';
import { rules as recommended } from '../../presets/recommended.json';
import { DEFAULT_MAX_SIZE } from '../../dist/rules/claude-md/claude-md-size';
import { DEFAULT_MAX_BYTES } from '../../dist/rules/claude-md/claude-md-codex-size';
import { redirects } from '../../vercel.json';
import headingAliases from '../../website/data/heading-aliases.json';
import stats from '../../website/data/rule-stats.json';
import showcase from '../../website/data/showcase-rules.json';

const site = 'https://claudelint.com';
const dist = process.argv[2] || 'website/.vitepress/dist';
const read = (file: string) => readFileSync(join(dist, file), 'utf8');
const files = (pattern: string) => globSync(pattern, { cwd: dist, posix: true, nocase: false });
const errors = new Set<string>();
function check(ok: unknown, message: string): void {
  if (!ok) errors.add(message);
}

function linksIn(text: string): string[] {
  return markdown
    .parse(text, {})
    .flatMap((token) =>
      (token.children ?? [])
        .filter((child) => child.type === 'link_open')
        .map((child) => child.attrGet('href')!)
    );
}

function pageInfo(file: string) {
  const { children } = parseDocument(read(file));
  const tags = (name: string) => DomUtils.getElementsByTagName(name, children);
  const byClass = (name: string) =>
    DomUtils.findAll((el) => el.attribs.class?.split(/\s+/).includes(name) ?? false, children);
  const meta = Object.fromEntries(
    tags('meta').map(({ attribs }) => [attribs.property || attribs.name, attribs.content])
  );
  const main = tags('main')[0] ?? byClass('VPHome')[0];
  const bodyLinks = main ? DomUtils.getElementsByTagName('a', main.children) : [];
  const ruleBadges = byClass('rule-header-badges')[0];
  const text = (node: typeof main) => DomUtils.textContent(node).replace(/\s+/g, ' ').trim();
  return {
    links: tags('a')
      .map((a) => a.attribs.href)
      .filter(Boolean),
    ids: new Set(DomUtils.findAll((el) => !!el.attribs.id, children).map((el) => el.attribs.id)),
    canonical: tags('link').find((link) => link.attribs.rel === 'canonical')?.attribs.href,
    meta,
    text: main ? text(main) : '',
    bodyLinks: bodyLinks.map((link) => link.attribs.href?.split('#')[0]),
    agentOnly: tags('llm-only').length,
    badges: byClass('rule-header-badge').map(text),
    afterRuleBadges: ruleBadges && DomUtils.nextElementSibling(ruleBadges)?.attribs.id,
    cards: byClass('rule-card').map((card) => ({
      link: card.attribs.href,
      badges: DomUtils.getElementsByTagName('span', card.children).map(text),
    })),
  };
}

const pages = new Map(
  files('**/*.html').map((file) => [
    '/' + file.replace(/^(index)?\.html$|\.html$/, ''),
    pageInfo(file),
  ])
);
for (const file of ['llms.txt', 'llms-full.txt']) {
  if (!statSync(join(dist, file), { throwIfNoEntry: false })?.size) {
    throw new Error(`Missing or empty ${file}. Run npm run docs:build first.`);
  }
}
const short = read('llms.txt');
const full = read('llms-full.txt');
const entries = linksIn(short);
const sitemap = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const exportsByRoute = new Map<string, string>();
const agentSetup = '/setup-guide.md';

function checkLink(from: string, href: string): void {
  const url = new URL(href, site + from);
  if (url.origin !== site) return;
  const path = decodeURIComponent(url.pathname);
  if (path === agentSetup) {
    check(existsSync(join(dist, path)), `${from}: missing ${path}`);
    return;
  }
  const route = path.replace(/\/index\.md$/, '/').replace(/\.(md|html)$/, '');
  const page = pages.get(route);
  if (
    !page &&
    !/\.(?:md|html)$/.test(path) &&
    statSync(join(dist, path), { throwIfNoEntry: false })?.isFile()
  )
    return;
  check(page, `${from}: missing destination ${href}`);
  if (url.hash) {
    check(page?.ids.has(decodeURIComponent(url.hash.slice(1))), `${from}: missing anchor ${href}`);
  }
}

for (const [route, page] of pages) {
  for (const href of page.links) checkLink(route, href);
  if (route === '/404') {
    check(page.meta.robots === 'noindex', 'The error page must be marked noindex');
    continue;
  }
  check(!/^\/(?:AGENTS$|data\/|public\/)/.test(route), `Non-page included: ${route}`);
  check(!page.agentOnly, `${route}: agent-only markup leaked into the HTML`);
  check(sitemap.includes(site + route), `Missing from sitemap: ${route}`);
  check(
    page.canonical === site + route && page.meta['og:url'] === site + route,
    `${route}: unexpected canonical or sharing URL`
  );
  const image = page.meta['og:image'];
  check(
    image?.startsWith(site + '/og/') && existsSync(join(dist, new URL(image).pathname)),
    `${route}: missing share image ${image}`
  );
  const name = (route === '/' ? '/index' : route) + '.md';
  const md = read(name).trim();
  check(entries.includes(name), `${name}: missing from llms.txt`);
  check(
    md.includes('url: ' + name + '\n') && full.includes(md),
    `${name}: missing or stale in llms-full.txt`
  );
  check(
    !/<(?:llm-only|RuleCard|RuleHeader)\b|<!--@include:/.test(md),
    `${name}: unresolved component`
  );
  for (const href of linksIn(md)) checkLink(route, href);
  exportsByRoute.set(route, md);
}
check(
  pages.has('/404') && !sitemap.includes(site + '/404') && sitemap.length === exportsByRoute.size,
  'Sitemap and published pages disagree'
);
check(
  entries.length === exportsByRoute.size + 1 &&
    new Set(entries).size === entries.length &&
    entries.includes(agentSetup) &&
    files('**/*.md').length === entries.length,
  'Unexpected, missing or duplicate agent pages'
);
check(
  !/^url: \/(?:AGENTS\.md|404\.md|public\/|data\/)/m.test(full),
  'Internal page in llms-full.txt'
);
check(
  read(agentSetup) === readFileSync('website/public/setup-guide.md', 'utf8'),
  'The raw setup guide is missing or stale'
);
const setup = read(agentSetup);
check(
  !/\binit\b[^\n\`]*--force/.test(setup),
  'Agent setup must not overwrite project configuration'
);
for (const { source, destination } of redirects) checkLink(source, destination);
for (const [route, headings] of Object.entries(headingAliases)) {
  for (const [current, aliases] of Object.entries(headings)) {
    for (const id of [current, ...aliases]) checkLink(route, '#' + id);
  }
}
for (const file of [
  'README.md',
  'RELEASING.md',
  'docs/releasing.md',
  ...globSync('skills/*/SKILL.md', { posix: true }),
  'CONTRIBUTING.md',
  '.claude-plugin/README.md',
  '.claude-plugin/DEVELOPMENT.md',
  'docs/projects/roadmap.md',
  'website/public/setup-guide.md',
]) {
  for (const href of linksIn(readFileSync(file, 'utf8'))) {
    if (href.startsWith(site + '/')) checkLink('/' + file, href);
  }
}

// Component-only content used to disappear in Markdown. Assert key instructions
// in the body, not in sidebar HTML or frontmatter.
function requireContent(route: string, ...phrases: string[]): void {
  const md = exportsByRoute.get(route)?.split('\n---\n').slice(1).join('\n') ?? '';
  for (const phrase of phrases) {
    check(md.includes(phrase), `${route}.md: missing ${phrase}`);
    check(pages.get(route)?.text.includes(phrase), `${route}: missing ${phrase} in page body`);
  }
}
const home = pages.get('/');
const homeExport = exportsByRoute.get('/') ?? '';
check(
  home?.meta['og:title']?.endsWith('The linter for Claude Code') &&
    home.meta['og:description'] === home.meta.description,
  'Home share card should match the Claude Code headline and description'
);
requireContent('/', 'The linter for Claude Code', 'Get Started', 'View on GitHub');
check(
  home &&
    !home.ids.has('codex') &&
    !/\bCodex\b|\bReplay\b/i.test([home.text, home.meta.description, homeExport].join(' ')),
  'Keep the homepage focused on Claude Code without extra demo controls'
);
check(
  homeExport.includes('npm install --save-dev claude-code-lint') &&
    homeExport.includes('npx --no claudelint check-all --verbose'),
  'The homepage Markdown must include the install and demo commands'
);
requireContent('/validators/claude-md', DEFAULT_MAX_SIZE.toLocaleString('en-US'));
check(
  pages.get('/validators/claude-md')?.cards[0]?.link === '/rules/claude-md/claude-md-size',
  'The CLAUDE.md validator should lead with its size check'
);
requireContent(
  '/guide/getting-started',
  'npm install --save-dev claude-code-lint',
  'npx --no claudelint check-all',
  '@docs/testing.md'
);
requireContent(
  '/guide/configuration',
  'print-config --format table',
  'AGENTS.md',
  `${DEFAULT_MAX_BYTES / 1024} KiB`,
  'codex plugin add claudelint@patrick-plugins',
  '$validate-all'
);
const start = pages.get('/guide/getting-started')?.text ?? '';
const firstCheck = start.indexOf('npx --no claudelint check-all');
check(
  firstCheck >= 0 && firstCheck < start.indexOf('npx --no claudelint init'),
  'Getting started should demonstrate a check before optional setup'
);
requireContent('/integrations/ci', 'lint-staged', '.husky/pre-commit', '::add-matcher::');
requireContent(
  '/integrations/hooks',
  'npx --no claudelint check-all --no-custom-rules --format compact',
  '.claude/settings.json'
);
requireContent(
  '/integrations/claude-code-plugin',
  '/plugin install claudelint@patrick-plugins',
  '/claudelint:validate-all',
  ...globSync('skills/*/SKILL.md', { posix: true }).map((path) => path.split('/')[1])
);
requireContent('/integrations/monorepos', '--workspaces', 'Can I override inherited rules?');
requireContent('/development/helper-library', 'findLinesMatching', 'line, text, match');
requireContent('/development/architecture', 'instruction', 'warning threshold');

const validators = ValidatorRegistry.getAllMetadata();
const rules = RuleRegistry.getAll();
check(
  rules.length === stats.total && validators.length === stats.categoryCount,
  'Stale rule statistics'
);
for (const { id } of validators) {
  const command = `validate-${id}`;
  const category = '/validators/' + id;
  requireContent(category, command);
  requireContent('/guide/cli-reference', command);
  check(
    exportsByRoute.get('/validators/overview')?.includes(command),
    `The Markdown validator index must include ${command}`
  );
  check(
    pages.get('/guide/file-discovery')?.bodyLinks.includes(category) &&
      exportsByRoute.get('/guide/file-discovery')?.includes('](' + category),
    `File discovery must link to ${category} in both formats`
  );
  const page = pages.get(category);
  check(page?.cards.length, `${category}: no featured rules`);
  const members = rules.filter((rule) => getCategoryDir(rule.category) === id);
  requireContent(
    category,
    `This validator includes ${members.length} ${members.length === 1 ? 'rule' : 'rules'}.`
  );
  check(
    members.length === stats.categories[id as keyof typeof stats.categories]?.count,
    `${category}: invalid count`
  );
  for (const card of page?.cards ?? []) {
    check(
      members.some((rule) => card.link === `/rules/${id}/${rule.id}`),
      `${category}: wrong card ${card.link}`
    );
  }
}

const index = exportsByRoute.get('/rules/overview') ?? '';
for (const rule of rules) {
  const { id, severity, fixable, schema } = rule;
  const level = recommended[id];
  const category = getCategoryDir(rule.category);
  const route = `/rules/${category}/${id}`;
  const page = pages.get(route);
  const md = exportsByRoute.get(route);
  const facts = `Severity: ${severity} · Recommended: ${level} · Fixable: ${fixable ? 'yes' : 'no'} · Configurable: ${schema ? 'yes' : 'no'}`;
  const badges = [
    severity === 'off' ? 'Deprecated' : severity === 'error' ? 'Error' : 'Warning',
    ...(fixable ? ['Fixable'] : []),
    ...(schema ? ['Configurable'] : []),
  ];
  check(page?.badges.join() === badges.join(), `${id}: incorrect page badges`);
  check(page?.afterRuleBadges === 'rule-details', `${id}: expected Rule Details after badges`);
  check(
    md?.includes(facts) && md.includes(`](/validators/${category})`),
    `${id}: incorrect Markdown facts`
  );
  check(
    page?.links.some((link) => link.endsWith(`/edit/main/src/rules/${category}/${id}.ts`)),
    `${id}: incorrect edit link`
  );
  check(
    index.includes(
      `| [\`${id}\`](${route}) | ${level} | ${severity} | ${fixable ? 'Yes' : 'No'} |`
    ),
    `${id}: missing or incorrect index entry`
  );
  const validator = '/validators/' + category;
  for (const card of pages.get(validator)?.cards.filter((card) => card.link === route) ?? []) {
    const expected =
      level === 'off' ? [badges[0], 'Off in recommended', ...badges.slice(1)] : badges;
    check(
      !pages.get(validator)?.text.includes(facts),
      `${validator}: duplicate Markdown facts for ${id}`
    );
    check(expected.join() === card.badges.join(), `${validator}: incorrect badges for ${id}`);
    check(
      exportsByRoute.get(validator)?.includes(`](${route}) — ${facts}`),
      `${validator}: missing card facts for ${id}`
    );
  }
}
for (const { rules: examples } of showcase) {
  for (const item of examples) {
    const rule = RuleRegistry.get(item.id);
    check(
      rule?.docs?.recommended &&
        item.severity === rule.severity &&
        item.fixable === rule.fixable &&
        item.link === `/rules/${getCategoryDir(rule.category)}/${rule.id}`,
      `Stale homepage item: ${item.id}`
    );
  }
}

if (errors.size) {
  for (const message of errors) log.error(message);
  process.exitCode = 1;
} else {
  log.info(
    `Verified ${exportsByRoute.size} pages and exports, ${validators.length} validators and ${rules.length} rules.`
  );
}
