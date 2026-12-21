<template>
  <section class="features-section" :class="{ instant }">
    <div class="features-inner" @focusin="onFocusIn" @focusout="onFocusOut">
      <span class="features-eyebrow">Validators</span>
      <h2 class="features-heading">What it catches</h2>
      <p class="features-subtitle">
        Circular CLAUDE.md imports, dangerous skill commands, misconfigured MCP servers &mdash;
        caught by
        <a href="/rules/overview" class="features-rules-link"
          >{{ totalRules }} rules across {{ categoryCount }} categories</a
        >
        before Claude ever sees them.
      </p>

      <!-- Tabs with sliding underline -->
      <div class="features-tabs-wrap" @pointerenter="onHoverEnter" @pointerleave="onHoverLeave">
        <div ref="tabsRef" class="features-tabs" role="group" aria-label="Examples by file type">
          <button
            v-for="(tab, i) in tabs"
            :key="tab.label"
            :class="['features-tab', { active: activeIndex === i }]"
            type="button"
            :aria-pressed="activeIndex === i"
            @click="selectTab(i, $event)"
          >
            <span ref="tabTextRefs">{{ tab.label }}</span>
          </button>

          <!-- Sliding underline -->
          <span class="features-underline" :style="underlineStyle" />
        </div>
      </div>

      <!-- Cards -->
      <div class="features-cards">
        <ShowcaseCard
          v-for="(rule, i) in activeRules"
          :key="`${activeIndex}-${rule.id}`"
          :rule-id="rule.id"
          :description="rule.summary"
          :severity="rule.severity"
          :fixable="rule.fixable"
          :link="rule.link"
          class="features-card-animated"
          :style="{
            animationDelay: `${i * 200}ms`,
          }"
        />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';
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
  totalRules: number;
  rules: ShowcaseRule[];
}

const props = defineProps<{ reducedMotion: boolean }>();
const TIMER_DURATION = 8000;

const tabs = showcaseTabs as ShowcaseTab[];
const totalRules = stats.total;
const categoryCount = stats.categoryCount;

const activeIndex = ref(0);
const instant = ref(false);
let hovering = false;
let keyboardFocus = false;
let lastSelection = -Infinity;

const tabsRef = ref<HTMLElement | null>(null);
const tabTextRefs = ref<HTMLElement[]>([]);
const underlineStyle = ref({ transform: 'none', visibility: 'hidden' });

let timer: ReturnType<typeof setTimeout> | null = null;
let timerStart = 0;
let remaining = TIMER_DURATION;

const activeRules = computed(() => tabs[activeIndex.value]?.rules || []);

function measureTab() {
  const container = tabsRef.value;
  const el = tabTextRefs.value[activeIndex.value];
  if (!container || !el) return;
  const containerRect = container.getBoundingClientRect();
  const textRect = el.getBoundingClientRect();
  const offset = textRect.left - containerRect.left + container.scrollLeft;
  underlineStyle.value = {
    transform: `translateX(${offset}px) scaleX(${textRect.width / 100})`,
    visibility: 'visible',
  };
}

function startTimer() {
  stopTimer();
  if (hovering || keyboardFocus || props.reducedMotion) return;
  timerStart = Date.now();
  timer = setTimeout(advance, remaining);
}

function stopTimer() {
  if (timer) clearTimeout(timer);
  timer = null;
}

function advance() {
  selectTab((activeIndex.value + 1) % tabs.length);
}

function selectTab(index: number, event?: MouseEvent) {
  if (index !== activeIndex.value) {
    const now = performance.now();
    // Don't restart the card sequence while someone is skipping through tabs.
    instant.value = event?.detail === 0 || now - lastSelection < 800;
    lastSelection = now;
    activeIndex.value = index;
  }
  remaining = TIMER_DURATION;
  startTimer();
}

function pauseTimer() {
  if (timer) remaining = Math.max(0, remaining - (Date.now() - timerStart));
  stopTimer();
}

function onHoverEnter(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return;
  hovering = true;
  pauseTimer();
}

function onHoverLeave() {
  if (!hovering) return;
  hovering = false;
  startTimer();
}

function onFocusIn(event: FocusEvent) {
  if (!(event.target instanceof HTMLElement) || !event.target.matches(':focus-visible')) return;
  keyboardFocus = true;
  pauseTimer();
}

function onFocusOut() {
  if (!keyboardFocus) return;
  keyboardFocus = false;
  startTimer();
}

watch(activeIndex, () => {
  nextTick(measureTab);
});

onMounted(() => {
  measureTab();
  window.addEventListener('resize', measureTab);
  document.fonts.ready.then(measureTab);
  startTimer();
});

onUnmounted(() => {
  window.removeEventListener('resize', measureTab);
  stopTimer();
});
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
  color: var(--vp-c-text-3);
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
  transition: color 0.2s;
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
  max-width: 100%;
  justify-content: center;
  gap: 0;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}

.features-tabs::-webkit-scrollbar {
  display: none;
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
  transition: color 0.2s;
}

@media (hover: hover) and (pointer: fine) {
  .features-tab:hover {
    color: var(--vp-c-text-1);
  }
}

.features-tab.active {
  color: var(--vp-c-text-1);
  font-weight: 600;
}

/* --- Sliding underline --- */

.features-underline {
  position: absolute;
  bottom: 0;
  height: 2px;
  background: var(--vp-c-text-1);
  border-radius: 1px;
  left: 0;
  width: 100px;
  transform-origin: left;
  transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
}

/* --- Card grid --- */

.features-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  text-align: left;
  min-height: 160px;
}

/* Stagger animation */
.features-card-animated {
  animation: cardFadeIn 400ms ease both;
}

@keyframes cardFadeIn {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.instant .features-underline,
.instant .features-tab,
.instant .features-card-animated {
  transition: none;
  animation: none;
}

@media (prefers-reduced-motion: reduce) {
  .features-underline {
    transition: none;
  }

  .features-card-animated {
    animation: none;
  }
}

/* --- Responsive --- */

@media (max-width: 959px) {
  .features-cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 639px) {
  .features-section {
    padding: 60px 24px;
  }

  .features-heading {
    font-size: 1.75rem;
  }

  .features-tabs {
    justify-content: flex-start;
  }

  .features-tab {
    /* Share the available space between labels on narrow screens. */
    flex: 1 0 auto;
    padding: 10px clamp(4px, 10vw - 28px, 14px);
    font-size: 0.8125rem;
  }

  .features-cards {
    grid-template-columns: 1fr;
  }
}
</style>
