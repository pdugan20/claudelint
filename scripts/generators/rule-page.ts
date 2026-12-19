/**
 * Rule Page Template Generator
 *
 * Generates VitePress-compatible markdown pages from rule metadata.
 * Output follows the standardized rule page structure.
 *
 * Usage: Called by scripts/generate/rule-docs.ts
 */

import { RuleMetadata, RuleCategory } from '../../src/types/rule';

/**
 * Map RuleCategory to directory name used in website/rules/
 */
const CATEGORY_DIR_MAP: Record<RuleCategory, string> = {
  'CLAUDE.md': 'claude-md',
  Skills: 'skills',
  Settings: 'settings',
  Hooks: 'hooks',
  MCP: 'mcp',
  Plugin: 'plugin',
  Commands: 'commands',
  Agents: 'agents',
  OutputStyles: 'output-styles',
  LSP: 'lsp',
  Approvals: 'approvals',
};

/**
 * Map RuleCategory to display name used in documentation
 */
const CATEGORY_DISPLAY_MAP: Record<RuleCategory, string> = {
  'CLAUDE.md': 'CLAUDE.md',
  Skills: 'Skills',
  Settings: 'Settings',
  Hooks: 'Hooks',
  MCP: 'MCP',
  Plugin: 'Plugin',
  Commands: 'Commands',
  Agents: 'Agents',
  OutputStyles: 'Output Styles',
  LSP: 'LSP',
  Approvals: 'Approvals',
};

/**
 * Get the directory name for a rule category
 */
export function getCategoryDir(category: RuleCategory): string {
  return CATEGORY_DIR_MAP[category];
}

/** Point readers to the discovery rules that apply to this file. */
function scopeLabel(meta: RuleMetadata): string {
  if (meta.id === 'claude-md-codex-size') return 'Codex instructions';
  if (meta.id.startsWith('skill-openai-yaml-')) return 'Codex skill metadata';
  if (meta.id.startsWith('mcp-codex-')) return 'Codex MCP servers';
  if (meta.id.startsWith('plugin-codex-')) return 'Codex plugin manifests';
  if (meta.id.startsWith('plugin-portable-')) return 'Agent Plugins manifests';
  if (meta.id === 'plugin-manifest-mismatch') return 'Claude Code, Codex and portable manifests';
  switch (meta.category) {
    case 'CLAUDE.md':
      if (meta.id.startsWith('claude-md-import-') || meta.id === 'claude-md-size') {
        return 'Instructions read by Claude Code';
      }
      if (/^claude-md-(glob-|paths|rules-)/.test(meta.id)) return 'Claude Code rules files';
      return 'Project instructions';
    case 'Skills':
      return 'Skill files';
    case 'Hooks':
      return 'Hook definitions';
    case 'Agents':
      return 'Claude Code subagents';
    case 'MCP':
      return 'Claude Code MCP servers';
    case 'Plugin':
      return 'Claude Code plugin files';
    default:
      return 'Claude Code ' + CATEGORY_DISPLAY_MAP[meta.category];
  }
}

export function ruleFacts(meta: RuleMetadata): string {
  return [
    `Severity: ${meta.severity}`,
    `Recommended: ${meta.docs?.recommended ? meta.severity : 'off'}`,
    `Fixable: ${meta.fixable ? 'yes' : 'no'}`,
    `Configurable: ${meta.schema ? 'yes' : 'no'}`,
  ].join(' · ');
}

/** Generate one reference page from the same metadata as the presets. */

export function generateRulePage(meta: RuleMetadata): string {
  const docs = meta.docs;
  if (!docs) {
    throw new Error(`Rule ${meta.id} missing docs metadata`);
  }

  const categoryDir = getCategoryDir(meta.category);
  const categoryDisplay = CATEGORY_DISPLAY_MAP[meta.category];
  const parts: string[] = [];

  // Frontmatter with description for SEO and OG images
  const fmDescription = meta.description.replace(/"/g, '\\"');
  parts.push('---');
  parts.push(`description: "${fmDescription}"`);
  parts.push('---');
  parts.push('');

  // Title (no "Rule:" prefix)
  parts.push(`# ${meta.id}`);
  parts.push('');

  // Header component with description and badges
  const escapedDesc = meta.description.replace(/"/g, '&quot;');
  parts.push(
    `<RuleHeader description="${escapedDesc}" severity="${meta.severity}" :fixable="${meta.fixable}" :configurable="${!!meta.schema}" category="${categoryDisplay}" />`
  );
  parts.push('');

  // Keep the badges accessible to clients that consume the Markdown export.
  parts.push('<llm-only>', '', ruleFacts(meta), '', '</llm-only>', '');
  const scope = `[${scopeLabel(meta)}](/validators/${categoryDir})`;
  const status = docs.recommended ? 'Enabled in recommended' : 'Off in recommended';
  parts.push(
    `${scope} · ${status} · [All rules in this category](/rules/overview#${categoryDir})`,
    ''
  );

  // Rule Details
  parts.push('## Rule Details');
  parts.push('');
  parts.push(docs.details.trim());
  parts.push('');

  // Examples - Incorrect
  if (docs.examples.incorrect.length > 0) {
    parts.push('### Incorrect');
    parts.push('');
    for (const example of docs.examples.incorrect) {
      parts.push(example.description);
      parts.push('');
      const fence = example.code.includes('```') ? '````' : '```';
      parts.push(fence + (example.language || 'yaml'));
      parts.push(example.code);
      parts.push(fence);
      parts.push('');
    }
  }

  // Examples - Correct
  if (docs.examples.correct.length > 0) {
    parts.push('### Correct');
    parts.push('');
    for (const example of docs.examples.correct) {
      parts.push(example.description);
      parts.push('');
      const fence = example.code.includes('```') ? '````' : '```';
      parts.push(fence + (example.language || 'yaml'));
      parts.push(example.code);
      parts.push(fence);
      parts.push('');
    }
  }

  // How To Fix
  if (docs.howToFix) {
    parts.push('## How To Fix');
    parts.push('');
    parts.push(docs.howToFix.trim());
    parts.push('');
  }

  // Options
  if (docs.optionExamples && docs.optionExamples.length > 0) {
    parts.push('## Options', '');
    parts.push(
      'Use these values in the rule’s `options` object. See [rule configuration](/guide/configuration#rules).',
      ''
    );
    if (meta.defaultOptions) {
      parts.push('Default options:');
      parts.push('');
      parts.push('```json');
      parts.push(JSON.stringify(meta.defaultOptions, null, 2));
      parts.push('```');
      parts.push('');
    }
    for (const example of docs.optionExamples) {
      parts.push(example.description + ':');
      parts.push('');
      parts.push('```json');
      parts.push(JSON.stringify(example.config, null, 2));
      parts.push('```');
      parts.push('');
    }
  } else if (!docs.options) {
    parts.push('## Options');
    parts.push('');
    parts.push('This rule does not have any configuration options.');
    parts.push('');
  }

  // When Not To Use It
  if (docs.whenNotToUse) {
    parts.push('## When Not To Use It');
    parts.push('');
    parts.push(docs.whenNotToUse.trim());
    parts.push('');
  }

  parts.push('## Configure this rule', '');
  const severity = docs.recommended ? 'off' : meta.severity;
  const action = docs.recommended ? 'disable' : 'enable';
  parts.push(
    `To ${action} this rule, merge this [rule setting](/guide/configuration#rules) into your configuration. Keep your existing preset.`,
    ''
  );
  parts.push(
    '```json',
    JSON.stringify({ extends: 'claudelint:recommended', rules: { [meta.id]: severity } }, null, 2),
    '```',
    ''
  );

  // Related Rules
  if (docs.relatedRules && docs.relatedRules.length > 0) {
    parts.push('## Related Rules');
    parts.push('');
    for (const relatedId of docs.relatedRules) {
      parts.push(`- [\`${relatedId}\`](/rules/${getCategoryDirForRuleId(relatedId)}/${relatedId})`);
    }
    parts.push('');
  }

  // Further Reading
  if (docs.furtherReading && docs.furtherReading.length > 0) {
    parts.push('## Further Reading');
    parts.push('');
    for (const link of docs.furtherReading) {
      parts.push(`- [${link.title}](${link.url})`);
    }
    parts.push('');
  }

  // Resources
  parts.push('## Resources');
  parts.push('');
  parts.push(
    `- [Rule Implementation](https://github.com/pdugan20/claudelint/blob/main/src/rules/${categoryDir}/${meta.id}.ts)`
  );
  parts.push(
    `- [Rule Tests](https://github.com/pdugan20/claudelint/blob/main/tests/rules/${categoryDir}/${meta.id}.test.ts)`
  );
  parts.push('');

  // Version (only if since is defined)
  if (meta.since) {
    parts.push('## Version');
    parts.push('');
    parts.push(`Available since: v${meta.since}`);
    parts.push('');
  }

  return parts.join('\n');
}

/**
 * Best-effort category directory lookup for a rule ID.
 * Uses the rule ID prefix to determine the category directory.
 */
function getCategoryDirForRuleId(ruleId: string): string {
  const prefixMap: Record<string, string> = {
    'claude-md': 'claude-md',
    skill: 'skills',
    settings: 'settings',
    hooks: 'hooks',
    mcp: 'mcp',
    plugin: 'plugin',
    commands: 'commands',
    agent: 'agents',
    'output-style': 'output-styles',
    lsp: 'lsp',
    approvals: 'approvals',
  };

  for (const [prefix, dir] of Object.entries(prefixMap)) {
    if (ruleId.startsWith(prefix)) {
      return dir;
    }
  }

  return 'unknown';
}
