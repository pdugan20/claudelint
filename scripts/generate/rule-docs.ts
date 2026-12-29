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
  'claude-md': 'CLAUDE.md',
  skills: 'Skills',
  settings: 'Settings',
  hooks: 'Hooks',
  mcp: 'MCP',
  plugin: 'Plugin',
  commands: 'Commands',
  agents: 'Agents',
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

// The order here is the order readers see on each validator page.
const FEATURED: Record<string, RuleId[]> = {
  agents: [
    'agent-name',
    'agent-name-filename-mismatch',
    'agent-skills-not-found',
    'agent-body-too-short',
  ],
  approvals: ['approvals-invalid-policy', 'approvals-invalid-classifier'],
  'claude-md': [
    'claude-md-size',
    'claude-md-import-missing',
    'claude-md-import-circular',
    'claude-md-file-not-found',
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
    'mcp-invalid-transport',
    'mcp-stdio-empty-command',
    'mcp-http-invalid-url',
    'mcp-invalid-env-var',
  ],
  'output-styles': [
    'output-style-name-directory-mismatch',
    'output-style-missing-guidelines',
    'output-style-body-too-short',
  ],
  plugin: [
    'plugin-name-required',
    'plugin-invalid-version',
    'plugin-missing-file',
    'plugin-invalid-marketplace-manifest',
  ],
  settings: [
    'settings-file-path-not-found',
    'settings-invalid-permission',
    'settings-invalid-env-var',
    'settings-permission-invalid-rule',
  ],
  skills: [
    'skill-dangerous-command',
    'skill-missing-version',
    'skill-name',
    'skill-missing-shebang',
  ],
};

const OVERVIEW_RULES: RuleId[] = [
  'claude-md-size',
  'skill-dangerous-command',
  'mcp-invalid-transport',
  'agent-body-too-short',
  'plugin-invalid-marketplace-manifest',
  'skill-missing-shebang',
];

function ruleCards(ids: RuleId[], category?: string): string[] {
  if (new Set(ids).size !== ids.length) throw new Error('Duplicate featured rule');
  const cards = ids.map((id) => {
    const meta = RuleRegistry.getRule(id)?.meta;
    if (!meta || (category && category !== getCategoryDir(meta.category))) {
      throw new Error(`Invalid featured rule ${id} in ${category ?? 'overview'}`);
    }
    const dir = getCategoryDir(meta.category);
    const title = CATEGORY_DISPLAY[dir];
    const link = `/rules/${dir}/${id}`;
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

    return {
      card: `<RuleCard ${attrs.join(' ')} />`,
      summary: `- [\`${id}\`](${link}) — ${ruleFacts(meta)}`,
    };
  });
  return [
    '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; margin: 16px 0;">',
    '',
    ...cards.flatMap(({ card }) => [card, '']),
    '</div>',
    '',
    '<llm-only>',
    '',
    ...cards.map(({ summary }) => summary),
    '',
    '</llm-only>',
    '',
  ];
}

// Keep Claude Code checks first in both the sidebar and the Markdown index.
function compareRules(a: { id: string }, b: { id: string }): number {
  const otherFormat = /-(codex|openai)-/;
  return (
    Number(otherFormat.test(a.id)) - Number(otherFormat.test(b.id)) || a.id.localeCompare(b.id)
  );
}

async function generateReference(categories: Map<string, { id: string }[]>): Promise<void> {
  const dir = join(WEBSITE_RULES_DIR, '../data/featured');
  await mkdir(dir, { recursive: true });
  const index = [
    '---',
    'description: Browse claudelint rules by category, severity and support for automatic fixes.',
    '---',
    '',
    '# Rules Reference',
    '',
    'Browse every validation rule by category. Each rule page includes severity, examples of correct and incorrect usage, and how to fix violations.',
    '',
    '## Featured Rules',
    '',
    ...ruleCards(OVERVIEW_RULES),
    'Browse the sidebar for the complete list of rules, or see the [Validators Overview](/validators/overview) for a summary of what each category checks.',
    '',
    '## Severity Levels',
    '',
    '- **Error** — Fails the check.',
    '- **Warning** — Reports a finding. Use `--max-warnings` to set a limit.',
    '- **Off** — Skips the rule.',
    '',
    'Change [rule severity](/guide/configuration#rules) in your configuration.',
    '',
    '## Auto-fixable Rules',
    '',
    '[Preview fixes](/guide/auto-fix) before applying them.',
    '',
    '```bash',
    'npx --no claudelint check-all --fix-dry-run',
    'npx --no claudelint check-all --fix',
    '```',
    '',
    '## See Also',
    '',
    '- [Validators Overview](/validators/overview)',
    '- [Custom Rules](/development/custom-rules)',
    '- [CLI Reference](/guide/cli-reference)',
    '',
    // The HTML sidebar already lists every rule. Markdown clients need that index here.
    '<llm-only>',
    '',
  ];
  for (const category of CATEGORY_ORDER) {
    const rules = categories.get(category);
    if (!rules || !FEATURED[category]) throw new Error(`Missing rules for ${category}`);
    const title = CATEGORY_DISPLAY[category];
    const fragment = [
      '<!-- markdownlint-disable-file MD041 -->',
      '',
      `This validator includes ${rules.length} ${rules.length === 1 ? 'rule' : 'rules'}.`,
      '',
      ...ruleCards(FEATURED[category], category),
    ];
    await writeFile(join(dir, category + '.md'), fragment.join('\n'));
    index.push(
      `[${title}](/validators/${category})`,
      '',
      '| Rule | Recommended | Severity | Fixable |',
      '|---|---|---|---|'
    );
    for (const { id } of [...rules].sort(compareRules)) {
      const meta = RuleRegistry.getRule(id)!.meta;
      const link = `/rules/${category}/${id}`;
      const ref = `[\`${id}\`](${link})`;
      const recommended = meta.docs?.recommended ? meta.severity : 'off';
      index.push(`| ${ref} | ${recommended} | ${meta.severity} | ${meta.fixable ? 'Yes' : 'No'} |`);
    }
    index.push('');
  }
  index.push('</llm-only>', '');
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
    const sortedRules = [...rules].sort(compareRules);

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
      ['claude-md-size', 'Ensures CLAUDE.md files do not exceed the maximum file size limit.'],
      [
        'claude-md-import-missing',
        'Detects @import directives that reference files which do not exist.',
      ],
      [
        'claude-md-import-circular',
        'Detects circular @import chains between CLAUDE.md files that would cause infinite loops.',
      ],
    ],
  },
  {
    label: 'Skills',
    examples: [
      [
        'skill-dangerous-command',
        'Detects dangerous shell commands in skill scripts that could cause system damage or data loss.',
      ],
      [
        'skill-hardcoded-secrets',
        'Detects hardcoded API keys, tokens, passwords, and other secrets in skill files.',
      ],
      ['skill-referenced-file-not-found', 'Detects references to missing files in SKILL.md.'],
    ],
  },
  {
    label: 'Agents',
    examples: [
      ['agent-description', 'Validates that agent descriptions meet minimum length requirements.'],
      ['agent-model', 'Validates that the agent model field is a recognized model name or ID.'],
      [
        'agent-skills-not-found',
        'Validates that skills referenced in agent frontmatter exist on disk.',
      ],
    ],
  },
  {
    label: 'MCP',
    examples: [
      ['mcp-invalid-transport', 'Validates that MCP server transport types are supported values.'],
      ['mcp-http-invalid-url', 'Validates that MCP HTTP transport URLs are well-formed.'],
      [
        'mcp-sse-transport-deprecated',
        'Warns when an MCP server uses the deprecated SSE transport type.',
      ],
    ],
  },
  {
    label: 'Plugins',
    examples: [
      [
        'plugin-invalid-version',
        'Validates that the plugin version follows semantic versioning format.',
      ],
      [
        'plugin-missing-file',
        'Validates that files and directories referenced in plugin.json exist on disk.',
      ],
      ['plugin-description-required', 'Warns when plugin.json is missing a description field.'],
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
