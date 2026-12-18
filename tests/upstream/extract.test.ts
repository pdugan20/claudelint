import {
  extractHookEvents,
  extractConfigKeys,
  extractYamlKeys,
  extractInlineCode,
  assertMinFacts,
} from '../../scripts/upstream/extract';
import { readFileSync } from 'fs';
import { join } from 'path';

const fixture = (name: string): string => readFileSync(join(__dirname, 'fixtures', name), 'utf8');

describe('extractHookEvents', () => {
  it('pulls event names out of the events table', () => {
    const events = extractHookEvents(fixture('hooks-sample.md'));
    expect(events).toEqual([
      'hook-event:MessageDisplay',
      'hook-event:PostToolUse',
      'hook-event:PreToolUse',
    ]);
  });
});

describe('assertMinFacts', () => {
  it('passes when a page meets its guard', () => {
    expect(() => assertMinFacts('hooks', ['a', 'b', 'c'], 3)).not.toThrow();
  });

  it('throws when upstream reformats a table into prose', () => {
    // The regression this guard exists to catch: extraction silently collapses to
    // near-zero facts and conformance would otherwise pass vacuously.
    const events = extractHookEvents(fixture('hooks-reformatted.md'));
    expect(() => assertMinFacts('hooks', events, 25)).toThrow(
      /hooks yielded \d+ facts, expected >= 25/
    );
  });
});

describe('linked event table rows', () => {
  it('extracts linked identifiers after upstream restyles a table', () => {
    expect(extractHookEvents('| [`DirectoryAdded`](#directoryadded) | Event |')).toEqual([
      'hook-event:DirectoryAdded',
    ]);
  });
});

describe('extractConfigKeys', () => {
  it('reads keys from the data entries Codex uses for its configuration reference', () => {
    const markdown = [
      '    {',
      '      key: "mcp_servers.<id>.command",',
      '      type: "string",',
      '    },',
      '    { key: "model", type: "string" },',
      '    { key: "profiles.<name>.*", type: "table" },',
    ].join('\n');
    expect(extractConfigKeys(markdown)).toEqual([
      'config-key:mcp_servers.<id>.command',
      'config-key:model',
      'config-key:profiles.<name>.*',
    ]);
  });
});

describe('extractYamlKeys', () => {
  it('builds dotted paths from nested maps and lists in YAML examples', () => {
    const markdown = [
      '```yaml',
      'interface:',
      '  display_name: "Name"',
      'dependencies:',
      '  tools:',
      '    - type: "mcp"',
      '      url: "https://example.com"',
      '    - type: "cli"',
      '  notes: "after the list"',
      'policy:',
      '  allow_implicit_invocation: false',
      '```',
    ].join('\n');
    expect(extractYamlKeys(markdown)).toEqual([
      'yaml-key:dependencies',
      'yaml-key:dependencies.notes',
      'yaml-key:dependencies.tools',
      'yaml-key:dependencies.tools.*.type',
      'yaml-key:dependencies.tools.*.url',
      'yaml-key:interface',
      'yaml-key:interface.display_name',
      'yaml-key:policy',
      'yaml-key:policy.allow_implicit_invocation',
    ]);
  });

  it('ignores code blocks in other languages', () => {
    expect(extractYamlKeys('```toml\nmodel = "x"\n```\n```json\n{"a": 1}\n```')).toEqual([]);
  });
});

describe('extractInlineCode', () => {
  it('collects file names and settings named in prose, skipping fenced code', () => {
    const markdown = [
      'Codex reads `AGENTS.override.md`, then `AGENTS.md`, up to `project_doc_max_bytes`.',
      'A span with spaces like `codex --cd subdir` and a number like `32` are skipped.',
      '```toml',
      'project_doc_fallback_filenames = ["`IGNORED.md`"]',
      '```',
    ].join('\n');
    expect(extractInlineCode(markdown)).toEqual([
      'code:AGENTS.md',
      'code:AGENTS.override.md',
      'code:project_doc_max_bytes',
    ]);
  });
});
