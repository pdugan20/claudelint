import DefaultTheme from 'vitepress/theme';
import { useRoute } from 'vitepress';
import { watch } from 'vue';
import { injectSpeedInsights } from '@vercel/speed-insights';
import { inject } from '@vercel/analytics';
import Layout from './Layout.vue';
import RuleBadge from './components/RuleBadge.vue';
import RuleCard from './components/RuleCard.vue';
import FeatureGrid from './components/FeatureGrid.vue';
import ConfigExample from './components/ConfigExample.vue';
import RuleCount from './components/RuleCount.vue';
import RuleHeader from './components/RuleHeader.vue';
import PromptDemo from './components/PromptDemo.vue';
import FeaturesSection from './components/FeaturesSection.vue';
import InstallCTA from './components/InstallCTA.vue';
import ShowcaseCard from './components/ShowcaseCard.vue';
import PipelineDiagram from './components/PipelineDiagram.vue';
import './style.css';

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    // VitePress expands Markdown includes after the LLM plugin's transform.
    // Their Markdown-only fallback must stay out of the rendered page.
    app.component('llm-only', () => null);
    app.component('RuleBadge', RuleBadge);
    app.component('RuleCard', RuleCard);
    app.component('FeatureGrid', FeatureGrid);
    app.component('ConfigExample', ConfigExample);
    app.component('RuleCount', RuleCount);
    app.component('RuleHeader', RuleHeader);
    app.component('PromptDemo', PromptDemo);
    app.component('FeaturesSection', FeaturesSection);
    app.component('InstallCTA', InstallCTA);
    app.component('ShowcaseCard', ShowcaseCard);
    app.component('PipelineDiagram', PipelineDiagram);
  },
  setup() {
    const route = useRoute();
    const update = () => {
      if (typeof document !== 'undefined') {
        document.body.classList.toggle('rules-page', route.path.startsWith('/rules/'));
      }
    };
    update();
    watch(() => route.path, update);
    injectSpeedInsights();
    inject();
  },
};
