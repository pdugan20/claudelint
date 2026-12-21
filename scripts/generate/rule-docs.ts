/**
 * Generate Rule Documentation from Source Code Metadata
 *
 * Reads all registered rules and generates VitePress-compatible
 * markdown pages in website/rules/<category>/<rule-id>.md.
 *
 * For rules with `meta.docs` metadata, generates from the template.
 * For rules without metadata, logs a warning (no docs generated).
 *
 * Usage: npm run docs:generate
 *
 * @see scripts/generators/rule-page.ts - Page template generator
 * @see src/types/rule-metadata.ts - Documentation type definitions
 */

import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { log } from '../util/logger';
import type { RuleId } from '../../src/rules/rule-ids';
import { generateRulePage, getCategoryDir, ruleFacts } from '../generators/rule-page';

// Import rule registration (side-effect: populates registry)
import '../../src/rules/index';
import { RuleRegistry } from '../../src/utils/rules/registry';

const WEBSITE_RULES_DIR = join(__dirname, '../../website/rules');

/**
 * Generate rule documentation pages
 */
async function generateRuleDocs(): Promise<void> {
  log.section('Generating Rule Documentation');

  const rules = RuleRegistry.getAllRules();
  log.info(`Found ${rules.length} registered rules`);

  let generated = 0;
  let skipped = 0;

  // Track categories we've seen for sidebar generation
  const categoryRules = new Map<string, { id: string; name: string }[]>();

  for (const rule of rules) {
    const meta = rule.meta;
    const categoryDir = getCategoryDir(meta.category);
    const outputDir = join(WEBSITE_RULES_DIR, categoryDir);
    const outputPath = join(outputDir, `${meta.id}.md`);

    // Ensure output directory exists
    await mkdir(outputDir, { recursive: true });

    // Track for sidebar
    if (!categoryRules.has(categoryDir)) {
      categoryRules.set(categoryDir, []);
    }
    categoryRules.get(categoryDir)!.push({ id: meta.id, name: meta.name });

    if (meta.docs) {
      // Generate from metadata
      const markdown = generateRulePage(meta);
      await writeFile(outputPath, markdown);
      generated++;
    } else {
      skipped++;
    }
  }

  // Generate sidebar data file
  await generateSidebarData(categoryRules);
  await generateReference(categoryRules);

  // Generate rule stats data file for dynamic counts
  await generateRuleStats(categoryRules);

  // Generate showcase rules data for landing page interactive feature section
  await generateShowcaseRules();

  log.blank();
  log.info(`Results:`);
  log.info(`  Generated from metadata: ${generated}`);
  if (skipped > 0) {
    log.warn(`  Skipped (no docs metadata): ${skipped}`);
  }
  log.info(`  Total rule pages: ${generated}`);
  log.blank();
  log.bracket.success('Rule documentation generated');
}

/**
 * Category display names for sidebar headers
 */
const CATEGORY_DISPLAY: Record<string, string> = {
  'claude-md': 'CLAUDE.md and AGENTS.md',
  skills: 'Skills',
  settings: 'Settings',
  hooks: 'Hooks',
  mcp: 'MCP',
  plugin: 'Plugin',
  commands: 'Commands',
  agents: 'Claude Code subagents',
  'output-styles': 'Output Styles',
  lsp: 'LSP',
  approvals: 'Approvals',
};

/**
 * Category sort order for sidebar
 */
const CATEGORY_ORDER: string[] = [
  'claude-md',
  'skills',
  'settings',
  'hooks',
  'mcp',
  'plugin',
  'agents',
  'lsp',
  'output-styles',
  'commands',
  'approvals',
];

// Authors select examples by ID. The registry owns every displayed fact.
const FEATURED: Record<string, RuleId[]> = {
  agents: [
    'agent-name',
    'agent-name-filename-mismatch',
    'agent-skills-not-found',
    'agent-body-too-short',
  ],
  approvals: ['approvals-invalid-policy', 'approvals-invalid-classifier'],
  'claude-md': [
    'claude-md-codex-size',
    'claude-md-import-missing',
    'claude-md-size',
    'claude-md-import-circular',
  ],
  commands: ['commands-deprecated-directory'],
  hooks: ['hooks-missing-script', 'hooks-invalid-event', 'hooks-invalid-config'],
  lsp: [
    'lsp-invalid-transport',
    'lsp-language-id-empty',
    'lsp-extension-missing-dot',
    'lsp-command-bare-name',
  ],
  mcp: [
    'mcp-codex-server-invalid',
    'mcp-invalid-transport',
    'mcp-stdio-empty-command',
    'mcp-invalid-env-var',
  ],
  'output-styles': [
    'output-style-name-directory-mismatch',
    'output-style-missing-guidelines',
    'output-style-body-too-short',
  ],
  plugin: [
    'plugin-manifest-mismatch',
    'plugin-codex-paths-invalid',
    'plugin-name-required',
    'plugin-invalid-version',
  ],
  settings: [
    'settings-file-path-not-found',
    'settings-invalid-permission',
    'settings-invalid-env-var',
    'settings-permission-invalid-rule',
  ],
  skills: [
    'skill-name-directory-mismatch',
    'skill-openai-yaml-invalid',
    'skill-frontmatter-unknown-keys',
    'skill-missing-shebang',
  ],
};

async function generateReference(categories: Map<string, { id: string }[]>): Promise<void> {
  const dir = join(WEBSITE_RULES_DIR, '../data/featured');
  await mkdir(dir, { recursive: true });
  const index = [
    '---',
    'description: Look up any claudelint rule by file type or ID. Compare the recommended preset, severity and automatic fixes.',
    '---',
    '',
    '# Rules reference',
    '',
    'Search for a rule ID from your report or browse by file type. **Recommended** shows the default preset. **Severity** shows the level when you enable a rule without an override. **Fixable** means claudelint can suggest an automatic fix.',
    '',
    'See [supported files](/guide/file-discovery), [configuration](/guide/configuration#rules) or [preview fixes](/guide/auto-fix).',
    '',
  ];
  for (const category of CATEGORY_ORDER) {
    const rules = categories.get(category);
    if (!rules || !FEATURED[category]) throw new Error(`Missing rules for ${category}`);
    const title = CATEGORY_DISPLAY[category];
    index.push(
      `## ${title} {#${category}}`,
      '',
      `[Which files are checked?](/validators/${category})`,
      '',
      '| Rule | Recommended | Severity | Fixable |',
      '|---|---|---|---|'
    );
    const cards: string[] = [];
    const links: string[] = [];
    for (const { id } of [...rules].sort((a, b) => a.id.localeCompare(b.id))) {
      const meta = RuleRegistry.getRule(id)!.meta;
      const link = `/rules/${category}/${id}`;
      const ref = `[\`${id}\`](${link})`;
      const recommended = meta.docs?.recommended ? meta.severity : 'off';
      index.push(`| ${ref} | ${recommended} | ${meta.severity} | ${meta.fixable ? 'Yes' : 'No'} |`);
      if (!FEATURED[category].some((key) => key === id)) continue;
      const props = {
        'rule-id': id,
        description: meta.description,
        category: title,
        link,
        severity: meta.severity === 'warn' ? 'warning' : meta.severity,
        ':fixable': String(meta.fixable),
        ':configurable': String(!!meta.schema),
        ':recommended': String(!!meta.docs?.recommended),
      };
      const attrs = Object.entries(props).map(
        ([key, value]) =>
          `${key}="${value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"`
      );
      cards.push(`<RuleCard ${attrs.join(' ')} />`);
      links.push(`- ${ref} — ${ruleFacts(meta)}`);
    }
    if (cards.length !== FEATURED[category].length)
      throw new Error(`Unknown or duplicate featured rule in ${category}`);
    index.push('');
    const fragment = [
      '<!-- markdownlint-disable-file MD041 -->',
      '',
      `[Browse all ${title} rules](/rules/overview#${category})`,
      '',
      '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">',
      '',
      ...cards.flatMap((card) => [card, '']),
      '</div>',
      '',
      '<llm-only>',
      '',
      ...links,
      '',
      '</llm-only>',
      '',
    ];
    await writeFile(join(dir, category + '.md'), fragment.join('\n'));
  }
  await writeFile(join(WEBSITE_RULES_DIR, 'overview.md'), index.join('\n'));
}

/**
 * Generate sidebar data JSON for VitePress config to consume
 */
async function generateSidebarData(
  categoryRules: Map<string, { id: string; name: string }[]>
): Promise<void> {
  const sidebar: Array<{
    text: string;
    collapsed: boolean;
    items: Array<{ text: string; link: string }>;
  }> = [];

  // Overview item first
  sidebar.push({
    text: 'Rules Reference',
    collapsed: false,
    items: [{ text: 'Overview', link: '/rules/overview' }],
  });

  // Sort categories by defined order
  const sortedCategories = [...categoryRules.entries()].sort((a, b) => {
    const aIdx = CATEGORY_ORDER.indexOf(a[0]);
    const bIdx = CATEGORY_ORDER.indexOf(b[0]);
    return (aIdx === -1 ? 999 : aIdx) - (bIdx === -1 ? 999 : bIdx);
  });

  for (const [categoryDir, rules] of sortedCategories) {
    const displayName = CATEGORY_DISPLAY[categoryDir] || categoryDir;
    // Sort rules alphabetically within category
    const sortedRules = [...rules].sort((a, b) => a.id.localeCompare(b.id));

    sidebar.push({
      text: displayName,
      collapsed: true,
      items: sortedRules.map((r) => ({
        text: r.id,
        link: `/rules/${categoryDir}/${r.id}`,
      })),
    });
  }

  const sidebarPath = join(WEBSITE_RULES_DIR, '_sidebar.json');
  await writeFile(sidebarPath, JSON.stringify(sidebar, null, 2) + '\n');
  log.info(`Generated sidebar data: ${sidebarPath}`);
}

/**
 * Generate rule stats JSON for dynamic counts in VitePress components
 */
async function generateRuleStats(
  categoryRules: Map<string, { id: string; name: string }[]>
): Promise<void> {
  const dataDir = join(__dirname, '../../website/data');
  await mkdir(dataDir, { recursive: true });

  const categories: Record<string, { display: string; count: number }> = {};
  let total = 0;

  // Sort categories by defined order
  const sortedCategories = [...categoryRules.entries()].sort((a, b) => {
    const aIdx = CATEGORY_ORDER.indexOf(a[0]);
    const bIdx = CATEGORY_ORDER.indexOf(b[0]);
    return (aIdx === -1 ? 999 : aIdx) - (bIdx === -1 ? 999 : bIdx);
  });

  for (const [categoryDir, rules] of sortedCategories) {
    const displayName = CATEGORY_DISPLAY[categoryDir] || categoryDir;
    categories[categoryDir] = {
      display: displayName,
      count: rules.length,
    };
    total += rules.length;
  }

  // These files are tracked. An unchanged registry must produce an identical build.
  const stats = {
    total,
    categoryCount: sortedCategories.length,
    categories,
  };

  const statsPath = join(dataDir, 'rule-stats.json');
  await writeFile(statsPath, JSON.stringify(stats, null, 2) + '\n');
  log.info(`Generated rule stats: ${statsPath}`);
}

/**
 * Curated showcase rules for the landing page interactive features section.
 * Each tab shows 3 hand-picked rules that best represent the category.
 */
const SHOWCASE_TABS: Array<{
  label: string;
  examples: [id: RuleId, summary: string][];
}> = [
  {
    label: 'CLAUDE.md',
    examples: [
      ['claude-md-import-circular', 'Catches files that import each other in a loop.'],
      ['claude-md-import-missing', 'Finds imports that point to missing files.'],
      ['claude-md-size', 'Warns when CLAUDE.md reaches your configured size limit.'],
    ],
  },
  {
    label: 'Skills',
    examples: [
      [
        'skill-dangerous-command',
        'Flags shell commands that could delete files or damage your system.',
      ],
      ['skill-hardcoded-secrets', 'Finds passwords, tokens, and API keys in skill files.'],
      ['skill-referenced-file-not-found', 'Catches links to missing files in SKILL.md.'],
    ],
  },
  {
    label: 'Subagents',
    examples: [
      ['agent-description', 'Flags descriptions shorter than 10 characters.'],
      ['agent-model', 'Catches unrecognized model names and IDs.'],
      ['agent-skills-not-found', 'Finds skills a subagent names but can’t load from disk.'],
    ],
  },
  {
    label: 'MCP',
    examples: [
      ['mcp-invalid-transport', 'Flags unsupported ways to connect to an MCP server.'],
      ['mcp-http-invalid-url', 'Catches malformed URLs for HTTP servers.'],
      ['mcp-invalid-env-var', 'Finds mistakes in environment variable references.'],
    ],
  },
  {
    label: 'Plugins',
    examples: [
      ['plugin-invalid-version', 'Checks that the plugin version follows semantic versioning.'],
      ['plugin-manifest-mismatch', 'Finds conflicting names or versions across plugin manifests.'],
      ['plugin-missing-file', 'Catches paths in plugin.json that point to missing files.'],
    ],
  },
];

/**
 * Generate showcase rules JSON for the landing page interactive features section
 */
async function generateShowcaseRules(): Promise<void> {
  const dataDir = join(__dirname, '../../website/data');
  await mkdir(dataDir, { recursive: true });

  const tabs = SHOWCASE_TABS.map((tab) => {
    const rules = tab.examples.map(([id, summary]) => {
      const rule = RuleRegistry.getRule(id);
      if (!rule) {
        throw new Error(`Showcase rule not found: ${id}`);
      }
      const meta = rule.meta;
      if (!meta.docs?.recommended) {
        throw new Error(`Homepage examples must run with the recommended preset: ${id}`);
      }
      const categoryDir = getCategoryDir(meta.category);
      return {
        id: meta.id,
        summary,
        severity: meta.severity,
        fixable: meta.fixable,
        link: `/rules/${categoryDir}/${meta.id}`,
      };
    });

    return { label: tab.label, rules };
  });

  const showcasePath = join(dataDir, 'showcase-rules.json');
  await writeFile(showcasePath, JSON.stringify(tabs, null, 2) + '\n');
  log.info(`Generated showcase rules: ${showcasePath}`);
}

generateRuleDocs().catch((err) => {
  log.fail(`Generation failed: ${err.message}`);
  process.exit(1);
});
