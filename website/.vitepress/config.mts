import { defineConfig } from 'vitepress';
import llmstxt from 'vitepress-plugin-llms';
import pkg from '../../package.json';
import headingAliases from '../data/heading-aliases.json';
import rulesSidebar from '../rules/_sidebar.json';
import claudeLight from './theme/claude-light.json';
import claudeDark from './theme/claude-dark.json';
import { sourceLinkPlugin } from './plugins/source-link';

const sidebar = {
  '/guide/': [
    {
      text: 'Getting Started',
      items: [
        { text: 'Getting Started', link: '/guide/getting-started' },
        { text: 'Why claudelint?', link: '/guide/why-claudelint' },
      ],
    },
    {
      text: 'Usage',
      items: [
        { text: 'Configuration', link: '/guide/configuration' },
        { text: 'CLI Reference', link: '/guide/cli-reference' },
        { text: 'File Discovery', link: '/guide/file-discovery' },
        { text: 'Auto-fix', link: '/guide/auto-fix' },
        { text: 'Inline Disables', link: '/guide/inline-disables' },
      ],
    },
    {
      text: 'Help',
      items: [{ text: 'Troubleshooting', link: '/guide/troubleshooting' }],
    },
  ],
  '/validators/': [
    {
      text: 'Validators',
      items: [
        { text: 'Overview', link: '/validators/overview' },
        { text: 'CLAUDE.md', link: '/validators/claude-md' },
        { text: 'Skills', link: '/validators/skills' },
        { text: 'Settings', link: '/validators/settings' },
        { text: 'Hooks', link: '/validators/hooks' },
        { text: 'MCP Servers', link: '/validators/mcp' },
        { text: 'Plugins', link: '/validators/plugin' },
        { text: 'Agents', link: '/validators/agents' },
        { text: 'LSP', link: '/validators/lsp' },
        { text: 'Output Styles', link: '/validators/output-styles' },
        { text: 'Commands', link: '/validators/commands' },
        { text: 'Approvals', link: '/validators/approvals' },
      ],
    },
  ],
  '/rules/': rulesSidebar,
  '/integrations/': [
    {
      text: 'Integrations',
      items: [
        { text: 'Overview', link: '/integrations/overview' },
        { text: 'CI/CD', link: '/integrations/ci' },
        { text: 'Claude Code Hooks', link: '/integrations/hooks' },
        { text: 'Npm Scripts', link: '/integrations/npm-scripts' },
        {
          text: 'Claude Code Plugin',
          link: '/integrations/claude-code-plugin',
        },
        { text: 'Monorepos', link: '/integrations/monorepos' },
        { text: 'SARIF', link: '/integrations/sarif' },
      ],
    },
  ],
  '/api/': [
    {
      text: 'API Reference',
      items: [
        { text: 'Overview', link: '/api/overview' },
        { text: 'ClaudeLint Class', link: '/api/claudelint-class' },
        { text: 'Functional API', link: '/api/functional-api' },
        { text: 'Types', link: '/api/types' },
        {
          text: 'Schemas',
          collapsed: false,
          items: [
            { text: 'Overview', link: '/api/schemas' },
            { text: 'Skills', link: '/api/schemas/skills' },
            { text: 'Agents', link: '/api/schemas/agents' },
            { text: 'Hooks', link: '/api/schemas/hooks' },
            { text: 'MCP', link: '/api/schemas/mcp' },
            { text: 'Plugin Manifest', link: '/api/schemas/plugin' },
            { text: 'Marketplace', link: '/api/schemas/marketplace' },
            { text: 'Settings', link: '/api/schemas/settings' },
            { text: 'LSP', link: '/api/schemas/lsp' },
            { text: 'Output Styles', link: '/api/schemas/output-styles' },
            { text: 'Rules', link: '/api/schemas/rules' },
          ],
        },
        { text: 'Formatters', link: '/api/formatters' },
        { text: 'Recipes', link: '/api/recipes' },
      ],
    },
  ],
  '/development/': [
    {
      text: 'Development',
      items: [
        { text: 'Overview', link: '/development/overview' },
        { text: 'Design Philosophy', link: '/development/design-philosophy' },
        { text: 'Architecture', link: '/development/architecture' },
        { text: 'Rule System', link: '/development/rule-system' },
        { text: 'Internals', link: '/development/internals' },
        {
          text: 'Custom Rules',
          link: '/development/custom-rules',
          items: [
            {
              text: 'Examples',
              link: '/development/custom-rules-examples',
            },
            {
              text: 'Troubleshooting',
              link: '/development/custom-rules-troubleshooting',
            },
          ],
        },
        { text: 'Helper Library', link: '/development/helper-library' },
        { text: 'Contributing', link: '/development/contributing' },
      ],
    },
  ],
};

export default defineConfig({
  title: 'claudelint',
  description: 'The linter for Claude Code',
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
      { text: 'Guide', link: '/guide/getting-started', activeMatch: '^/guide/' },
      {
        text: 'Validators',
        link: '/validators/overview',
        activeMatch: '^/validators/',
      },
      { text: 'Rules', link: '/rules/overview', activeMatch: '^/rules/' },
      { text: 'Integrations', link: '/integrations/overview', activeMatch: '^/integrations/' },
      { text: 'API', link: '/api/overview', activeMatch: '^/api/' },
      { text: 'Development', link: '/development/overview', activeMatch: '^/development/' },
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

    sidebar,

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
        const oldIds = [...((id && aliases[route]?.[id]) || [])];
        if (route.startsWith('/rules/') && id === 'rule-details') {
          oldIds.push('configure-this-rule');
          if (!tokens.some((token) => token.attrGet('id') === 'options')) oldIds.push('options');
        }
        return tag + oldIds.map((old) => `<span id="${md.utils.escapeHtml(old)}"></span>`).join('');
      };
    },
  },

  vite: {
    plugins: [
      llmstxt({
        excludeIndexPage: false,
        sidebar: [
          { text: 'Home', items: [{ text: 'Home', link: '/index' }] },
          ...Object.values(sidebar).flat(),
        ],
        ignoreFiles: ['404.md', '**/AGENTS.md', 'public/**', 'data/**'],
        details: '[Set up claudelint with Claude Code](/setup-guide.md).',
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
