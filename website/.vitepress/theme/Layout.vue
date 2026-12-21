<script setup lang="ts">
import DefaultTheme from 'vitepress/theme';
import { useData } from 'vitepress';
import { onMounted, onUnmounted, watch, nextTick, ref } from 'vue';
import TerminalDemo from './components/TerminalDemo.vue';
import FeaturesSection from './components/FeaturesSection.vue';
import PromptDemo from './components/PromptDemo.vue';
import HomeFooter from './components/HomeFooter.vue';

const { Layout } = DefaultTheme;
const { frontmatter } = useData();

// Re-mount demos when the system preference changes to stop their timers.
const reducedMotion = ref(false);
let preference: MediaQueryList;
function syncMotion() {
  reducedMotion.value = preference.matches;
}

function ensureMainLandmark() {
  if (typeof document === 'undefined') return;
  const el = document.querySelector('.VPHome');
  if (el && !document.querySelector('main')) {
    el.setAttribute('role', 'main');
  }
}

onMounted(() => {
  preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  syncMotion();
  preference.addEventListener('change', syncMotion);
  ensureMainLandmark();
  watch(
    () => frontmatter.value.layout,
    () => nextTick(ensureMainLandmark)
  );
});
onUnmounted(() => preference?.removeEventListener('change', syncMotion));
</script>

<template>
  <Layout>
    <template v-if="frontmatter.layout === 'home'" #home-hero-image>
      <TerminalDemo :key="`terminal-${reducedMotion}`" :reduced-motion="reducedMotion" />
    </template>
    <template v-if="frontmatter.layout === 'home'" #home-hero-after>
      <FeaturesSection :key="`features-${reducedMotion}`" :reduced-motion="reducedMotion" />
      <PromptDemo :key="`prompt-${reducedMotion}`" :reduced-motion="reducedMotion" />
    </template>
    <template v-if="frontmatter.layout === 'home'" #layout-bottom>
      <HomeFooter />
    </template>
  </Layout>
</template>
