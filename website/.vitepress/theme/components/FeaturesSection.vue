<template>
  <section class="features-section">
    <div class="features-inner">
      <span class="features-eyebrow">Validators</span>
      <h2 class="features-heading">What it catches</h2>
      <p class="features-subtitle">
        Find circular imports, hardcoded secrets, and invalid MCP server URLs.
        <a href="/rules/overview" class="features-rules-link"
          >Browse all {{ totalRules }} rules across {{ categoryCount }} categories</a
        >.
      </p>

      <div class="features-tabs-wrap">
        <div class="features-tabs" role="group" aria-label="Examples by file type">
          <button
            v-for="(tab, i) in tabs"
            :key="tab.label"
            class="features-tab"
            type="button"
            :aria-pressed="activeIndex === i"
            @click="activeIndex = i"
          >
            <span>{{ tab.label }}</span>
          </button>
        </div>
      </div>

      <!-- Cards -->
      <div class="features-cards">
        <ShowcaseCard
          v-for="rule in activeRules"
          :key="`${activeIndex}-${rule.id}`"
          :rule-id="rule.id"
          :description="rule.summary"
          :severity="rule.severity"
          :fixable="rule.fixable"
          :link="rule.link"
        />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import ShowcaseCard from './ShowcaseCard.vue';
import showcaseTabs from '../../../data/showcase-rules.json';
import stats from '../../../data/rule-stats.json';

interface ShowcaseRule {
  id: string;
  summary: string;
  severity: 'error' | 'warn' | 'off';
  fixable: boolean;
  link: string;
}

interface ShowcaseTab {
  label: string;
  rules: ShowcaseRule[];
}

const tabs = showcaseTabs as ShowcaseTab[];
const totalRules = stats.total;
const categoryCount = stats.categoryCount;

const activeIndex = ref(0);
const activeRules = computed(() => tabs[activeIndex.value]?.rules || []);
</script>

<style scoped>
.features-section {
  background: var(--vp-c-bg-alt);
  padding: 96px 24px;
}

.features-inner {
  max-width: 960px;
  margin: 0 auto;
  text-align: center;
}

.features-eyebrow {
  display: block;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--vp-c-text-2);
  margin-bottom: 12px;
}

.features-heading {
  font-family: var(--cl-font-heading);
  font-size: 2.25rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--vp-c-text-1);
  margin: 0 0 12px;
}

.features-subtitle {
  font-size: 1.05rem;
  line-height: 1.6;
  color: var(--vp-c-text-2);
  margin: 0 auto 28px;
  max-width: 640px;
}

.features-rules-link {
  display: inline;
  font-size: inherit;
  font-weight: 500;
  color: var(--vp-c-text-2);
  text-decoration: underline;
  text-underline-offset: 2px;
}

@media (hover: hover) and (pointer: fine) {
  .features-rules-link:hover {
    color: var(--vp-c-text-1);
  }
}

/* --- Tabs --- */

.features-tabs-wrap {
  margin-bottom: 40px;
}

.features-tabs {
  position: relative;
  display: inline-flex;
  justify-content: center;
  flex-wrap: wrap;
}

.features-tab {
  padding: 6px 14px;
  font-size: 0.9375rem;
  font-weight: 500;
  color: var(--vp-c-text-2);
  background: none;
  border: none;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
}

@media (hover: hover) and (pointer: fine) {
  .features-tab:hover {
    color: var(--vp-c-text-1);
  }
}

.features-tab[aria-pressed='true'] {
  color: var(--vp-c-text-1);
}

.features-tab[aria-pressed='true'] span {
  border-bottom: 2px solid currentcolor;
  padding-bottom: 4px;
}

/* --- Card grid --- */

.features-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  text-align: left;
  min-height: 160px;
}

/* --- Responsive --- */

@media (max-width: 759px) {
  .features-section {
    padding: 60px 24px;
  }

  .features-heading {
    font-size: 1.75rem;
  }

  .features-tabs {
    width: 100%;
    max-width: 380px;
    justify-content: space-between;
  }

  .features-tab {
    padding: 10px 0;
    font-size: clamp(0.75rem, 3.6vw, 0.875rem);
  }

  .features-cards {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
