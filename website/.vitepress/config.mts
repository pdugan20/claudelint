import { defineConfig } from 'vitepress';
import llmstxt from 'vitepress-plugin-llms';
import pkg from '../../package.json';
import headingAliases from '../data/heading-aliases.json';
import rulesSidebar from '../rules/_sidebar.json';
import claudeLight from './theme/claude-light.json';
import claudeDark from './theme/claude-dark.json';
import { sourceLinkPlugin } from './plugins/source-link';

// Keep existing URLs while grouping pages by what readers want to do.
const guide = {
  text: 'Guide',
  items: [
    { text: 'Getting started', link: '/guide/getting-started' },
    { text: 'Why claudelint?', link: '/guide/why-claudelint' },
    { text: 'CLI reference', link: '/guide/cli-reference' },
    { text: 'Configuration', link: '/guide/configuration' },
    { text: 'Preview and apply fixes', link: '/guide/auto-fix' },
    { text: 'Suppress a finding', link: '/guide/inline-disables' },
    { text: 'Troubleshooting', link: '/guide/troubleshooting' },
  ],
};
const integrations = {
  text: 'Integrations',
  items: [
    { text: 'Overview', link: '/integrations/overview' },
    { text: 'Install the plugin', link: '/integrations/claude-code-plugin' },
    { text: 'Run at Claude Code startup', link: '/integrations/hooks' },
    { text: 'Use npm scripts', link: '/integrations/npm-scripts' },
    { text: 'Check a monorepo', link: '/integrations/monorepos' },
    { text: 'Run in CI', link: '/integrations/ci' },
    { text: 'Publish SARIF', link: '/integrations/sarif' },
  ],
};
const extensions = {
  text: 'Custom rules',
  items: [
    { text: 'Write a custom rule', link: '/development/custom-rules' },
    { text: 'Examples', link: '/development/custom-rules-examples' },
    { text: 'Helper library', link: '/development/helper-library' },
    { text: 'Troubleshoot a rule', link: '/development/custom-rules-troubleshooting' },
  ],
};
const validators = {
  text: 'Validators',
  items: [
    { text: 'Overview', link: '/validators/overview' },
    { text: 'File discovery', link: '/guide/file-discovery' },
    { text: 'CLAUDE.md and AGENTS.md', link: '/validators/claude-md' },
    { text: 'Skills', link: '/validators/skills' },
    { text: 'Settings', link: '/validators/settings' },
    { text: 'Hooks', link: '/validators/hooks' },
    { text: 'MCP servers', link: '/validators/mcp' },
    { text: 'Plugin manifests', link: '/validators/plugin' },
    { text: 'Claude Code subagents', link: '/validators/agents' },
    { text: 'LSP', link: '/validators/lsp' },
    { text: 'Output styles', link: '/validators/output-styles' },
    { text: 'Commands', link: '/validators/commands' },
    { text: 'Approvals', link: '/validators/approvals' },
  ],
};
const schemas = {
  text: 'File schemas',
  items: [
    { text: 'Overview', link: '/api/schemas' },
    { text: 'Skills', link: '/api/schemas/skills' },
    { text: 'Claude Code subagents', link: '/api/schemas/agents' },
    { text: 'Hooks', link: '/api/schemas/hooks' },
    { text: 'MCP', link: '/api/schemas/mcp' },
    { text: 'Plugin manifest', link: '/api/schemas/plugin' },
    { text: 'Marketplace', link: '/api/schemas/marketplace' },
    { text: 'Settings', link: '/api/schemas/settings' },
    { text: 'LSP', link: '/api/schemas/lsp' },
    { text: 'Output styles', link: '/api/schemas/output-styles' },
    { text: 'Path-scoped rules', link: '/api/schemas/rules' },
  ],
};
const api = {
  text: 'Node.js API',
  items: [
    { text: 'Overview', link: '/api/overview' },
    { text: 'ClaudeLint class', link: '/api/claudelint-class' },
    { text: 'Functional API', link: '/api/functional-api' },
    { text: 'Types', link: '/api/types' },
    { text: 'Formatters', link: '/api/formatters' },
    { text: 'Recipes', link: '/api/recipes' },
  ],
};
const contribute = {
  text: 'Contribute',
  items: [
    { text: 'Overview', link: '/development/overview' },
    { text: 'Set up and contribute', link: '/development/contributing' },
    { text: 'Design philosophy', link: '/development/design-philosophy' },
    { text: 'Architecture', link: '/development/architecture' },
    { text: 'Rule system', link: '/development/rule-system' },
    { text: 'Internals', link: '/development/internals' },
  ],
};

export default defineConfig({
  title: 'claudelint',
  description: 'The linter for Claude Code. Also supports Codex.',
  lang: 'en-US',

  base: '/',
  cleanUrls: true,
  srcExclude: ['**/AGENTS.md', 'public/**', 'data/**'],
  lastUpdated: true,
  deadLinks: 'error',

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    ['link', { rel: 'icon', href: '/favicon.ico', sizes: '32x32' }],
    ['link', { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' }],
    ['link', { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' }],
    ['link', { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' }],
    ['link', { rel: 'manifest', href: '/site.webmanifest' }],
    ['meta', { name: 'theme-color', content: '#1a1a19' }],
    // Preload font + logos to eliminate FOUT and logo flash
    [
      'link',
      {
        rel: 'preload',
        as: 'font',
        type: 'font/woff2',
        href: '/fonts/source-serif-4-latin.woff2',
        crossorigin: '',
      },
    ],
    ['link', { rel: 'preload', as: 'image', type: 'image/svg+xml', href: '/logo.svg' }],
    ['link', { rel: 'preload', as: 'image', type: 'image/svg+xml', href: '/logo-dark.svg' }],
    ['meta', { property: 'og:site_name', content: 'claudelint' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
  ],

  themeConfig: {
    logo: {
      light: '/logo.svg',
      dark: '/logo-dark.svg',
      alt: '',
    },
    nav: [
      { text: 'Guide', link: '/guide/getting-started', activeMatch: '^/guide/(?!file-discovery)' },
      {
        text: 'Validators',
        link: '/validators/overview',
        activeMatch: '^/(validators/|guide/file-discovery|api/schemas)',
      },
      { text: 'Rules', link: '/rules/overview', activeMatch: '^/rules/' },
      { text: 'Integrations', link: '/integrations/overview', activeMatch: '^/integrations/' },
      { text: 'API', link: '/api/overview', activeMatch: '^/api/(?!schemas)' },
      { text: 'Contribute', link: '/development/overview', activeMatch: '^/development/' },
      {
        text: `v${pkg.version}`,
        items: [
          {
            text: 'Changelog',
            link: 'https://github.com/pdugan20/claudelint/blob/main/CHANGELOG.md',
          },
          {
            text: 'Releases',
            link: 'https://github.com/pdugan20/claudelint/releases',
          },
        ],
      },
    ],

    sidebar: {
      '/guide/file-discovery': [validators, schemas],
      '/validators/': [validators, schemas],
      '/api/schemas': [validators, schemas],
      '/api/': [api, schemas],
      '/development/': [contribute, extensions],
      '/integrations/': [integrations, guide],
      '/guide/': [guide, integrations, extensions],
      '/rules/': rulesSidebar,
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/pdugan20/claudelint' },
      {
        icon: 'npm',
        link: 'https://www.npmjs.com/package/claude-code-lint',
      },
    ],

    editLink: {
      pattern: ({ relativePath }) => {
        const rule = /^rules\/([^/]+\/[^/]+)\.md$/.exec(relativePath);
        const source = rule
          ? 'src/rules/' + rule[1] + '.ts'
          : relativePath === 'rules/overview.md'
            ? 'scripts/generate/rule-docs.ts'
            : 'website/' + relativePath;
        return 'https://github.com/pdugan20/claudelint/edit/main/' + source;
      },
      text: 'Edit this page on GitHub',
    },

    search: {
      provider: 'local',
      options: {
        // Separate the label and shortcut in the button's text content.
        translations: {
          button: { buttonText: 'Search ', buttonAriaLabel: 'Search, ⌘ K or Ctrl K' },
        },
      },
    },

    outline: {
      level: [2, 3],
    },
  },

  markdown: {
    theme: {
      light: claudeLight as any,
      dark: claudeDark as any,
    },
    config(md) {
      md.use(sourceLinkPlugin);
      // Keep old deep links on the matching headings without changing the
      // canonical outline, search titles or Markdown exports.
      const aliases: Record<string, Record<string, string[]>> = headingAliases;
      const open = md.renderer.rules.heading_open;
      md.renderer.rules.heading_open = (tokens, index, options, env, renderer) => {
        const tag = open
          ? open(tokens, index, options, env, renderer)
          : renderer.renderToken(tokens, index, options);
        const route = '/' + env.relativePath?.replace(/\.md$/, '');
        const id = tokens[index].attrGet('id');
        const oldIds = (id && aliases[route]?.[id]) || [];
        return tag + oldIds.map((old) => `<span id="${md.utils.escapeHtml(old)}"></span>`).join('');
      };
    },
  },

  vite: {
    plugins: [
      llmstxt({
        excludeIndexPage: false,
        sidebar: [
          { ...guide, items: [{ text: 'Home', link: '/index' }, ...guide.items] },
          validators,
          schemas,
          ...rulesSidebar,
          integrations,
          api,
          contribute,
          extensions,
        ],
        ignoreFiles: ['404.md', '**/AGENTS.md', 'public/**', 'data/**'],
        details:
          '[Check or set up a project with an agent](/setup-guide.md). Start here for existing configurations, Codex targets and reporting coverage.',
      }),
    ],
  },

  sitemap: {
    hostname: 'https://claudelint.com',
    transformItems: (items) => items.filter(({ url }) => !/(^|\/)404(?:\.html)?$/.test(url)),
  },

  transformPageData(pageData) {
    if (pageData.relativePath === '404.md') {
      pageData.frontmatter.head = [['meta', { name: 'robots', content: 'noindex' }]];
      return;
    }
    const isHomepage = pageData.relativePath === 'index.md';
    const title = pageData.frontmatter.title || pageData.title;
    const description =
      pageData.frontmatter.description || pageData.description || 'claudelint documentation';
    const canonicalUrl = `https://claudelint.com/${pageData.relativePath}`
      .replace(/index\.md$/, '')
      .replace(/\.md$/, '');
    const ogTitle = isHomepage
      ? `claudelint - ${pageData.frontmatter.titleTemplate}`
      : `${title} | claudelint`;

    // Per-page OG image slug (must match scripts/generate/og-images.ts)
    const ogSlug = isHomepage
      ? 'index'
      : pageData.relativePath
          .replace(/\.md$/, '')
          .replace(/\/index$/, '')
          .replace(/\//g, '-');
    const ogImageUrl = `https://claudelint.com/og/${ogSlug}.png`;

    pageData.frontmatter.head ??= [];
    pageData.frontmatter.head.push(
      // SEO
      ['meta', { name: 'description', content: description }],
      ['link', { rel: 'canonical', href: canonicalUrl }],
      // Open Graph
      ['meta', { property: 'og:title', content: ogTitle }],
      ['meta', { property: 'og:description', content: description }],
      ['meta', { property: 'og:url', content: canonicalUrl }],
      ['meta', { property: 'og:type', content: isHomepage ? 'website' : 'article' }],
      ['meta', { property: 'og:image', content: ogImageUrl }],
      ['meta', { property: 'og:image:width', content: '1200' }],
      ['meta', { property: 'og:image:height', content: '630' }],
      ['meta', { property: 'og:image:alt', content: ogTitle }],
      // Twitter
      ['meta', { name: 'twitter:title', content: ogTitle }],
      ['meta', { name: 'twitter:description', content: description }],
      ['meta', { name: 'twitter:image', content: ogImageUrl }]
    );
  },
});
