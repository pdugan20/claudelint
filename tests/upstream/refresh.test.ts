import { readFileSync } from 'fs';
import { join } from 'path';
import {
  indexPageOf,
  normalize,
  parseIndex,
  readPageIndex,
  selectedSources,
} from '../../scripts/upstream/refresh';
import { DOCS_SOURCES, WATCHLIST } from '../../src/upstream/watchlist';

/**
 * Representative llms.txt content: a markdown bullet list of doc links in the real
 * format (`- [Title](https://code.claude.com/docs/en/<slug>.md): description`), padded
 * out past the 50-page floor so the "extracts slugs" test doesn't also have to fight
 * the guard test below.
 */
function buildLlmsTxt(slugs: string[]): string {
  const lines = slugs.map(
    (slug) => `- [${slug}](https://code.claude.com/docs/en/${slug}.md): Docs for ${slug}.`
  );
  return ['# Claude Code documentation', '', '## Docs', '', ...lines].join('\n');
}

const REPRESENTATIVE_SLUGS = [
  'overview',
  'quickstart',
  'common-workflows',
  'sub-agents',
  'output-styles',
  'hooks',
  'hooks-guide',
  'github-actions',
  'mcp',
  'troubleshooting',
  'third-party-integrations',
  'memory',
  'settings',
  'iam',
  'security',
  'monitoring-usage',
  'costs',
  'analytics',
  'legal-and-compliance',
  'network-config',
  'model-context-protocol',
  'plugins',
  'plugins-reference',
  'plugin-marketplaces',
  'plugin-dependencies',
  'skills',
  'agent-sdk-overview',
  'slash-commands',
  'cli-reference',
  'interactive-mode',
  'terminal-config',
  'devcontainer',
  'amazon-bedrock',
  'google-vertex-ai',
  'llm-gateway',
  'corporate-proxy',
  'sdk-overview',
  'sdk-typescript',
  'sdk-python',
  'sdk-headless',
  'sdk-permissions',
  'sdk-sessions',
  'sdk-streaming-vs-single-mode',
  'sdk-mcp',
  'sdk-custom-tools',
  'sdk-subagents',
  'sdk-slash-commands',
  'sdk-cost-tracking',
  'setup',
  'data-usage',
  'statuses-and-checkpoints',
  'checkpointing',
  'claude-code-on-the-web',
  'vs-code',
  'jetbrains',
];

describe('normalize', () => {
  it('strips the boilerplate documentation-index preamble', () => {
    const input = [
      '> ## Documentation Index',
      '> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt',
      '> Use this file to discover all available pages before exploring further.',
      '',
      '# Hooks',
    ].join('\n');
    expect(normalize(input)).toBe('# Hooks');
  });

  it('strips volatile theme attributes from code fences', () => {
    expect(normalize('```json theme={null}\n{}\n```')).toBe('```json\n{}\n```');
  });

  it('strips trailing whitespace and normalizes trailing newlines', () => {
    expect(normalize('# Title   \n\n\n')).toBe('# Title');
  });
});

describe('parseIndex', () => {
  it('preserves nested page slugs without collapsing their parents', () => {
    const slugs = [
      ...REPRESENTATIVE_SLUGS,
      'plugins/manifest-reference',
      'plugins/marketplace-reference',
      'agent-sdk/mcp',
    ];
    expect(parseIndex(buildLlmsTxt(slugs))).toEqual([...slugs].sort());
  });
  it('extracts slugs from a representative llms.txt snippet', () => {
    const llmsTxt = buildLlmsTxt(REPRESENTATIVE_SLUGS);
    expect(parseIndex(llmsTxt)).toEqual([...REPRESENTATIVE_SLUGS].sort());
  });

  it('throws when the parsed page count collapses below the floor', () => {
    // The regression this guard exists to catch: llms.txt reshapes its URL format (or
    // the page list genuinely shrinks to near-nothing), the regex stops matching, and
    // parseIndex would otherwise silently return a near-empty list that overwrites
    // _index.json and permanently kills the [NEW PAGE] signal with no error.
    const reshaped = [
      '# Claude Code documentation',
      '',
      '- [Hooks](https://docs.claude.com/hooks): Docs for hooks.',
      '- [MCP](https://docs.claude.com/mcp): Docs for mcp.',
    ].join('\n');
    expect(() => parseIndex(reshaped)).toThrow(/parseIndex yielded 0 pages, expected >= 50/);
  });
});

describe('titled code fences', () => {
  it('normalizes theme attributes without losing the settings filename', () => {
    expect(normalize('```json managed-settings.json theme={null}\n{}\n```')).toBe(
      '```json managed-settings.json\n{}\n```'
    );
  });
});

describe('normalize for other docs sites', () => {
  it('strips the site-search frontmatter agentskills.io prepends', () => {
    const input = [
      '---',
      'agent:',
      '  instructions: Use this search API to find relevant content.',
      '  endpoint: https://agentskills.io/.well-known/search?q={query}',
      '---',
      '',
      '> ## Documentation Index',
      '> Fetch the complete documentation index at: https://agentskills.io/llms.txt',
      '',
      '# Specification',
    ].join('\n');
    expect(normalize(input)).toBe('# Specification');
  });

  it('strips the llms.txt pointer from learn.chatgpt.com pages', () => {
    const input = [
      '# Hooks',
      '',
      '> For the complete documentation index, see [llms.txt](https://learn.chatgpt.com/llms.txt). Markdown versions are available.',
      '',
      'Hooks are scripts.',
    ].join('\n');
    expect(normalize(input)).toBe('# Hooks\n\nHooks are scripts.');
  });
});

describe('parseIndex for each docs source', () => {
  const many = (make: (i: number) => string, count: number) =>
    Array.from({ length: count }, (_, i) => make(i)).join('\n');

  it('reads Codex pages from the learn.chatgpt.com index', () => {
    const llmsTxt = many(
      (i) => `- [Page](https://learn.chatgpt.com/docs/area/page-${i}.md): x`,
      120
    );
    const pages = parseIndex(llmsTxt, DOCS_SOURCES.codex);
    expect(pages).toHaveLength(120);
    expect(pages).toContain('area/page-7');
  });

  it('reads Agent Skills pages', () => {
    const llmsTxt = many((i) => `- [Page](https://agentskills.io/skill-creation/p${i}.md): x`, 6);
    expect(parseIndex(llmsTxt, DOCS_SOURCES['agent-skills'])).toContain('skill-creation/p3');
  });

  it('identifies Agent Plugins pages by title, since its llms.txt is the full text', () => {
    const llmsTxt = many((i) => `---\ntitle: Page ${i}\ntype: reference\n---\n# Page ${i}`, 9);
    expect(parseIndex(llmsTxt, DOCS_SOURCES['agent-plugins'])).toContain('Page 4');
  });

  it('names the source when its index collapses below the floor', () => {
    expect(() => parseIndex('# Codex\n', DOCS_SOURCES.codex)).toThrow(/expected >= 100 for codex/);
  });
});

describe('page index file', () => {
  it('reads the earlier Claude-only shape as the claude-code source', () => {
    expect(readPageIndex('{"pages":["hooks","mcp"]}')).toEqual({ 'claude-code': ['hooks', 'mcp'] });
  });

  it('reads the per-source shape', () => {
    expect(readPageIndex('{"sources":{"codex":["hooks"]}}')).toEqual({ codex: ['hooks'] });
  });
});

describe('selectedSources', () => {
  it('refreshes every source by default', () => {
    expect(selectedSources([])).toEqual(Object.keys(DOCS_SOURCES));
  });

  it('accepts a comma-separated --source list in either form', () => {
    expect(selectedSources(['--source', 'codex,agent-skills'])).toEqual(['codex', 'agent-skills']);
    expect(selectedSources(['--source=agent-plugins'])).toEqual(['agent-plugins']);
  });

  it('rejects an unknown or missing source', () => {
    expect(() => selectedSources(['--source', 'cursor'])).toThrow(/--source expects/);
    expect(() => selectedSources(['--source'])).toThrow(/--source expects/);
  });
});

describe('indexPageOf', () => {
  it('matches every watched page with an index entry to a page in the committed index', () => {
    const index = readPageIndex(
      readFileSync(join(__dirname, '../../docs-baseline/_index.json'), 'utf8')
    );
    const unmatched = WATCHLIST.filter((e) => e.source === 'claude-code' || e.indexPage)
      .filter((e) => !(index[e.source] ?? []).includes(indexPageOf(e)))
      .map((e) => e.id);
    expect(unmatched).toEqual([]);
  });
});
