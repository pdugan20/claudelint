import { readFileSync } from 'fs';
import { join } from 'path';
import { z } from 'zod';
import {
  AGENT_PLUGINS_VERSIONS,
  AGENT_PLUGIN_MANIFEST_SCHEMAS,
  AgentPluginManifestSchema,
} from '../../src/schemas/agent-plugin-manifest.schema';
import {
  CodexPluginInterfaceSchema,
  CodexPluginSettingsSchema,
} from '../../src/schemas/codex-plugin-manifest.schema';
import { tableKeys } from '../../scripts/upstream/schema-keys';

interface JsonSchema {
  properties: Record<string, { properties?: Record<string, unknown> }>;
  required: string[];
}

const fixture = (version: string): JsonSchema =>
  JSON.parse(
    readFileSync(
      join(__dirname, 'fixtures', 'agent-plugins', `${version}-plugin.schema.json`),
      'utf8'
    )
  ) as JsonSchema;

/**
 * The Agent Plugins JSON schemas in fixtures/agent-plugins are copies of
 * https://agent-plugins.org/schemas/<version>/plugin.schema.json. The Zod schemas must define
 * the same top-level fields, required fields and author fields.
 */
describe.each(AGENT_PLUGINS_VERSIONS)('Agent Plugins %s manifest schema', (version) => {
  const official = fixture(version);
  const modeled = AGENT_PLUGIN_MANIFEST_SCHEMAS[version];

  it('has the same top-level fields', () => {
    expect(Object.keys(modeled.shape).sort()).toEqual(Object.keys(official.properties).sort());
  });

  it('requires the same fields', () => {
    const required = Object.entries(modeled.shape)
      .filter(([, field]) => !(field as z.ZodTypeAny).isOptional())
      .map(([key]) => key);
    expect(required.sort()).toEqual([...official.required].sort());
  });

  it('has the same author fields', () => {
    const author = (modeled.shape['author'] as z.ZodOptional<z.ZodObject<z.ZodRawShape>>).unwrap();
    expect(Object.keys(author.shape).sort()).toEqual(
      Object.keys(official.properties['author'].properties ?? {}).sort()
    );
  });
});

describe('Agent Plugins plugin names', () => {
  const official = fixture('1.1.0') as unknown as {
    properties: { name: { pattern: string; not: { pattern: string }; maxLength: number } };
  };
  const { pattern, not, maxLength } = official.properties.name;
  const officialAccepts = (name: string) =>
    name.length >= 1 &&
    name.length <= maxLength &&
    new RegExp(pattern).test(name) &&
    !new RegExp(not.pattern).test(name);

  it.each([
    'my-plugin',
    'a',
    'a.b-c9',
    '9lives',
    'My-Plugin',
    'my--plugin',
    'my..plugin',
    '-plugin',
    'plugin.',
    'my plugin',
    'my_plugin',
    '',
    'x'.repeat(64),
    'x'.repeat(65),
  ])('agrees with the official schema on %j', (name) => {
    const accepted = AgentPluginManifestSchema.shape.name.safeParse(name).success;
    expect(accepted).toBe(officialAccepts(name));
  });
});

describe('Agent Plugins specification manifest fields', () => {
  const spec = readFileSync(
    join(__dirname, '../../docs-baseline/agent-plugins-specification.md'),
    'utf8'
  );

  it('match the latest modeled version, plus the extensions field', () => {
    const documented = tableKeys(spec, [
      { heading: '5.3 Required fields [#53-required-fields]', min: 2 },
      { heading: '5.4 Metadata fields [#54-metadata-fields]', min: 10 },
    ]);
    expect([...documented, 'extensions'].sort()).toEqual(
      Object.keys(AgentPluginManifestSchema.shape).sort()
    );
  });
});

/** The OpenAI settings in every JSON example on the plugin packaging page. */
function documentedOpenAiSettings(page: string): Array<Record<string, unknown>> {
  const found: Array<Record<string, unknown>> = [];
  for (const [, body] of page.matchAll(/```json\n([\s\S]*?)```/g)) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(body);
    } catch {
      continue;
    }
    const settings = (parsed as { extensions?: Record<string, unknown> }).extensions?.[
      'com.openai'
    ];
    if (settings && typeof settings === 'object') {
      found.push(settings as Record<string, unknown>);
    }
  }
  return found;
}

describe('Codex plugin settings', () => {
  const page = readFileSync(join(__dirname, '../../docs-baseline/codex-plugins.md'), 'utf8');
  const examples = documentedOpenAiSettings(page);

  it('model every documented extensions["com.openai"] field', () => {
    expect(examples.length).toBeGreaterThanOrEqual(2);
    const settingsKeys = new Set(examples.flatMap((example) => Object.keys(example)));
    expect([...settingsKeys].filter((key) => !(key in CodexPluginSettingsSchema.shape))).toEqual(
      []
    );
  });

  it('model every documented interface field', () => {
    const interfaceKeys = new Set(
      examples.flatMap((example) => Object.keys((example.interface as object) ?? {}))
    );
    expect(interfaceKeys.size).toBeGreaterThanOrEqual(10);
    expect([...interfaceKeys].filter((key) => !(key in CodexPluginInterfaceSchema.shape))).toEqual(
      []
    );
  });

  it('accept every documented example', () => {
    for (const example of examples) {
      expect(CodexPluginSettingsSchema.safeParse(example).success).toBe(true);
    }
  });
});
