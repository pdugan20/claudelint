import { DOCS_SOURCES, WATCHLIST } from '../../src/upstream/watchlist';

describe('watchlist', () => {
  it('watches the plugin-dependencies page that was previously missed', () => {
    const ids = WATCHLIST.map((e) => e.id);
    expect(ids).toContain('plugin-dependencies');
  });

  it('uses the raw markdown endpoint of a known docs host for every entry', () => {
    expect(WATCHLIST.length).toBeGreaterThan(0);
    for (const entry of WATCHLIST) {
      expect(entry.url).toMatch(
        /^https:\/\/(code\.claude\.com\/docs\/en|learn\.chatgpt\.com\/docs|developers\.openai\.com|agentskills\.io|agent-plugins\.org)\/.+\.md$/
      );
    }
  });

  it('assigns every entry to a known docs source', () => {
    for (const entry of WATCHLIST) {
      expect(Object.keys(DOCS_SOURCES)).toContain(entry.source);
    }
  });

  it('keeps Claude Code pages on code.claude.com', () => {
    for (const entry of WATCHLIST.filter((e) => e.source === 'claude-code')) {
      expect(entry.url.startsWith('https://code.claude.com/docs/en/')).toBe(true);
    }
  });

  it('declares a positive minFacts guard for every entry', () => {
    expect(WATCHLIST.length).toBeGreaterThan(0);
    for (const entry of WATCHLIST) {
      expect(entry.minFacts).toBeGreaterThan(0);
    }
  });

  it('has no duplicate page ids', () => {
    const ids = WATCHLIST.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
