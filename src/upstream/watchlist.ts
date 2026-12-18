/**
 * Upstream docs watchlist.
 *
 * Pages whose content claudelint models, from Claude Code's docs, Codex's docs and the
 * open Agent Skills and Agent Plugins specifications. The refresh script snapshots each
 * one; the conformance check asserts our Zod schemas match what they document.
 *
 * minFacts guards against silent extractor failure: if upstream reformats a table into
 * prose, a naive parser yields zero facts and conformance would pass vacuously. Fewer
 * than minFacts is a hard error, not an empty result.
 */

export type ExtractorId =
  | 'hook-events'
  | 'field-tables'
  | 'json-keys'
  | 'frontmatter-keys'
  | 'permission-rules'
  | 'config-keys'
  | 'yaml-keys'
  | 'inline-code';

/** A documentation site claudelint follows. */
export type DocsSourceId = 'claude-code' | 'codex' | 'agent-skills' | 'agent-plugins';

export interface DocsSource {
  id: DocsSourceId;
  /** Page index the refresh reads to report new and removed pages. */
  indexUrl: string;
  /** Matches one page in the index. The first capture group is the page's identifier. */
  pagePattern: RegExp;
  /**
   * Minimum pages the index must yield. Below this the parser broke, and writing the
   * near-empty list would silently end new-page detection for this source.
   */
  minIndexPages: number;
}

export const DOCS_SOURCES: Record<DocsSourceId, DocsSource> = {
  'claude-code': {
    id: 'claude-code',
    indexUrl: 'https://code.claude.com/docs/llms.txt',
    pagePattern: /code\.claude\.com\/docs\/en\/([a-z0-9-]+(?:\/[a-z0-9-]+)*)(?:\.md)?/g,
    minIndexPages: 50,
  },
  codex: {
    id: 'codex',
    // developers.openai.com/codex redirects here.
    indexUrl: 'https://learn.chatgpt.com/llms.txt',
    pagePattern: /learn\.chatgpt\.com\/docs\/([a-z0-9_-]+(?:\/[a-z0-9_-]+)*)\.md/g,
    minIndexPages: 100,
  },
  'agent-skills': {
    id: 'agent-skills',
    indexUrl: 'https://agentskills.io/llms.txt',
    pagePattern: /agentskills\.io\/([a-z0-9-]+(?:\/[a-z0-9-]+)*)\.md/g,
    minIndexPages: 5,
  },
  'agent-plugins': {
    id: 'agent-plugins',
    // This llms.txt is the full text of every page, so pages are identified by title.
    indexUrl: 'https://agent-plugins.org/llms.txt',
    pagePattern: /^title: (.+)$/gm,
    minIndexPages: 8,
  },
};

export interface WatchEntry {
  /** Stable slug; also the baseline filename. */
  id: string;
  /** Documentation site the page belongs to. */
  source: DocsSourceId;
  /**
   * Raw markdown endpoint. Verified: code.claude.com, learn.chatgpt.com,
   * developers.openai.com, agentskills.io and agent-plugins.org serve .md pages.
   */
  url: string;
  /**
   * The page's identifier in its source's index, when it differs from the URL path, so
   * the refresh can tell a new page apart from one already watched.
   */
  indexPage?: string;
  /** Which deterministic extractors to run over this page. */
  extractors: ExtractorId[];
  /** Zod schema names this page is authoritative for. */
  governs: string[];
  /** Minimum facts this page must yield. Below this is a detector malfunction. */
  minFacts: number;
}

const DOCS = 'https://code.claude.com/docs/en';

export const WATCHLIST: WatchEntry[] = [
  {
    id: 'hooks',
    source: 'claude-code',
    url: `${DOCS}/hooks.md`,
    extractors: ['hook-events', 'field-tables'],
    governs: ['HooksConfigSchema'],
    minFacts: 25,
  },
  {
    id: 'plugins-reference',
    source: 'claude-code',
    url: `${DOCS}/plugins/manifest-reference.md`,
    extractors: ['field-tables', 'json-keys', 'frontmatter-keys'],
    governs: ['PluginManifestSchema', 'LSPConfigSchema'],
    // Raised from 15 after confirming frontmatter-keys' real yield (110 facts as of
    // this refresh); still well below the true count for margin.
    minFacts: 60,
  },
  {
    id: 'plugin-dependencies',
    source: 'claude-code',
    url: `${DOCS}/plugins/dependencies.md`,
    extractors: ['field-tables', 'json-keys'],
    governs: ['PluginManifestSchema'],
    minFacts: 3,
  },
  {
    id: 'plugin-marketplaces',
    source: 'claude-code',
    url: `${DOCS}/plugins/marketplace-reference.md`,
    extractors: ['field-tables', 'json-keys'],
    governs: ['MarketplaceMetadataSchema'],
    minFacts: 5,
  },
  {
    id: 'skills',
    source: 'claude-code',
    url: `${DOCS}/skills.md`,
    // Documents claudelint-governed frontmatter fields the same YAML-example-only way
    // memory.md does for `paths`; also covered by tables today, but frontmatter-keys
    // closes the blind spot if a future field is added example-only.
    extractors: ['field-tables', 'frontmatter-keys'],
    governs: ['SkillFrontmatterSchema'],
    // Raised from 8 after confirming frontmatter-keys' real yield (22 facts as of this
    // refresh); still well below the true count for margin.
    minFacts: 15,
  },
  {
    id: 'sub-agents',
    source: 'claude-code',
    url: `${DOCS}/sub-agents.md`,
    // Same rationale as `skills` above: frontmatter-only documentation style exists
    // upstream (memory.md), so close the blind spot here too.
    extractors: ['field-tables', 'frontmatter-keys'],
    governs: ['AgentFrontmatterSchema'],
    // Raised from 4 after confirming frontmatter-keys' real yield (42 facts as of this
    // refresh); still well below the true count for margin.
    minFacts: 20,
  },
  {
    id: 'mcp',
    source: 'claude-code',
    url: `${DOCS}/mcp.md`,
    extractors: ['field-tables', 'json-keys'],
    governs: ['MCPConfigSchema'],
    minFacts: 3,
  },
  {
    id: 'output-styles',
    source: 'claude-code',
    url: `${DOCS}/output-styles.md`,
    extractors: ['field-tables'],
    governs: ['OutputStyleFrontmatterSchema'],
    minFacts: 2,
  },
  {
    id: 'settings-reference',
    source: 'claude-code',
    url: `${DOCS}/settings-reference.md`,
    extractors: ['field-tables', 'json-keys'],
    // The key reference moved out of settings.md, which now covers file precedence.
    // SettingsSchema is registered and
    // conformance is enforced in both directions by tests/upstream/settings-keys.test.ts
    // (names) and tests/upstream/field-types.test.ts (documented example values).
    governs: ['SettingsSchema'],
    minFacts: 10,
  },
  {
    id: 'permissions',
    source: 'claude-code',
    url: `${DOCS}/permissions.md`,
    extractors: ['permission-rules'],
    // This page governs semantic rules, not schema keys. check:upstream runs its
    // examples through the three permission rules in both settings file scopes.
    governs: [],
    minFacts: 15,
  },
  {
    id: 'tools-reference',
    source: 'claude-code',
    url: `${DOCS}/tools-reference.md`,
    extractors: ['field-tables'],
    // `ToolNames` is a z.enum rather than a document schema, so it has no SCHEMA_REGISTRY
    // entry to name here. Conformance is enforced in both directions by
    // tests/upstream/tool-names.test.ts, the same way settings keys are.
    governs: [],
    minFacts: 30,
  },
  {
    id: 'memory',
    source: 'claude-code',
    url: `${DOCS}/memory.md`,
    // memory.md documents the `paths` field only via a YAML frontmatter example, never
    // as a `field:` table row, so field-tables alone legitimately finds nothing here.
    extractors: ['field-tables', 'frontmatter-keys'],
    governs: ['RulesFrontmatterSchema'],
    minFacts: 1,
  },
  {
    id: 'approvals-policy',
    source: 'claude-code',
    url: `${DOCS}/approvals-policy.md`,
    extractors: ['field-tables'],
    // ApprovalsPolicySchema validates YAML, not a JSON document schema, so it has no
    // SCHEMA_REGISTRY entry. tests/upstream/approvals-keys.test.ts checks its keys against
    // this page's key tables in both directions.
    governs: [],
    minFacts: 20,
  },
  {
    id: 'approvals-classifiers',
    source: 'claude-code',
    url: `${DOCS}/approvals-classifiers.md`,
    extractors: ['field-tables'],
    // Same as approvals-policy: tests/upstream/approvals-keys.test.ts checks
    // ClassifierDefinitionSchema against "Classifier definition file keys".
    governs: [],
    minFacts: 8,
  },

  // Agent Skills specification: the frontmatter every Agent Skills client shares.
  {
    id: 'agent-skills-specification',
    source: 'agent-skills',
    url: 'https://agentskills.io/specification.md',
    indexPage: 'specification',
    extractors: ['field-tables'],
    // Shared fields are checked against SkillFrontmatterSchema by
    // tests/upstream/agent-skills-keys.test.ts. The Claude-only fields that schema also
    // models are not in this specification, so the check runs in one direction only.
    governs: [],
    minFacts: 5,
  },

  // Agent Plugins specification: the portable plugin.json at a plugin's root.
  {
    id: 'agent-plugins-specification',
    source: 'agent-plugins',
    url: 'https://agent-plugins.org/specification.md',
    indexPage: 'Agent Plugins Specification',
    extractors: ['field-tables', 'json-keys'],
    // tests/upstream/agent-plugins-keys.test.ts checks the schema against this page's field
    // tables and against copies of the official JSON schemas.
    governs: ['AgentPluginManifestSchema'],
    minFacts: 40,
  },

  // Codex. None of these govern a schema yet. Codex support (PAT-333 to PAT-335) adds
  // the schemas and their conformance tests.
  {
    id: 'codex-agents-md',
    source: 'codex',
    url: 'https://learn.chatgpt.com/docs/agent-configuration/agents-md.md',
    indexPage: 'agent-configuration/agents-md',
    // The page is prose. Inline code captures the file names and settings it names,
    // such as AGENTS.override.md and project_doc_max_bytes.
    extractors: ['inline-code'],
    governs: [],
    minFacts: 8,
  },
  {
    id: 'codex-skills',
    source: 'codex',
    url: 'https://learn.chatgpt.com/docs/build-skills.md',
    indexPage: 'build-skills',
    // agents/openai.yaml is documented by a YAML example, so yaml-keys reads its fields.
    extractors: ['field-tables', 'frontmatter-keys', 'yaml-keys'],
    governs: [],
    minFacts: 12,
  },
  {
    id: 'codex-plugins',
    source: 'codex',
    // Plugin packaging is on developers.openai.com and isn't in the learn.chatgpt.com index.
    url: 'https://developers.openai.com/plugins/build/plugins.md',
    extractors: ['field-tables', 'json-keys'],
    governs: ['CodexPluginSettingsSchema'],
    minFacts: 20,
  },
  {
    id: 'codex-hooks',
    source: 'codex',
    url: 'https://learn.chatgpt.com/docs/hooks.md',
    indexPage: 'hooks',
    // Codex hook events are kept apart from Claude Code's: check:upstream compares only
    // claude-code pages with HooksConfigSchema.
    extractors: ['hook-events', 'field-tables'],
    governs: [],
    minFacts: 30,
  },
  {
    id: 'codex-config-reference',
    source: 'codex',
    url: 'https://learn.chatgpt.com/docs/config-file/config-reference.md',
    indexPage: 'config-file/config-reference',
    // Keys are listed as `key: "..."` entries in a data block, not as table rows.
    extractors: ['config-keys'],
    governs: [],
    minFacts: 300,
  },
];
