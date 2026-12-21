<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';

const props = defineProps<{ label: string; autoplay?: boolean }>();
const container = ref<HTMLElement>();
const state = ref<'waiting' | 'playing' | 'paused' | 'done'>(props.autoplay ? 'waiting' : 'done');
const enabled = ref(false);
const run = ref(0);
const actions = { waiting: 'Play', playing: 'Pause', paused: 'Resume', done: 'Replay' };

function toggle() {
  observer?.disconnect();
  if (state.value === 'done') run.value++;
  state.value = state.value === 'playing' ? 'paused' : 'playing';
}

function onEnd(event: AnimationEvent) {
  if ((event.target as Element).classList.contains('demo-last')) state.value = 'done';
}

let observer: IntersectionObserver | undefined;
let motion: MediaQueryList;

function updateMotion() {
  enabled.value = motion.matches;
  if (!enabled.value) {
    observer?.disconnect();
    state.value = 'done';
  }
}

onMounted(() => {
  motion = window.matchMedia('(prefers-reduced-motion: no-preference) and (scripting: enabled)');
  updateMotion();
  motion.addEventListener('change', updateMotion);
  if (state.value !== 'waiting') return;
  observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.intersectionRatio >= 0.3 && state.value === 'waiting') {
        state.value = 'playing';
        observer?.disconnect();
      }
    },
    { threshold: 0.3 }
  );
  observer.observe(container.value!);
});

onUnmounted(() => {
  observer?.disconnect();
  motion.removeEventListener('change', updateMotion);
});
</script>

<template>
  <div ref="container" class="home-demo" :data-state="state">
    <div :key="run" @animationend="onEnd"><slot /></div>
    <button
      v-if="enabled"
      class="demo-control"
      type="button"
      :aria-label="`${actions[state]} ${label}`"
      @click="toggle"
    >
      {{ actions[state] }}
    </button>
  </div>
</template>

<style scoped>
.home-demo {
  position: relative;
  text-align: left;
  font-family: 'SF Mono', 'Cascadia Code', 'Fira Code', 'Menlo', monospace;
  color: #abb2bf;
}

.demo-control {
  width: 68px;
  position: absolute;
  right: 8px;
  top: 4px;
  padding: 8px;
  font-size: 0.75rem;
  font-family: var(--vp-font-family-base);
  line-height: 24px;
  color: inherit;
  border-radius: 4px;
}

.demo-control:focus-visible {
  outline: 2px solid currentcolor;
}

@media (hover: hover) and (pointer: fine) {
  .demo-control:hover {
    color: #e5e5e5;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
}

/* The complete transcript stays in the document, including without JS.
   Move a cover over monospace text instead of rewriting it on every keystroke. */
@media (prefers-reduced-motion: no-preference) and (scripting: enabled) {
  .home-demo:not([data-state='done']) :deep(.demo-input) {
    display: inline-block;
    position: relative;
    overflow: hidden;
    vertical-align: top;
  }

  .home-demo:not([data-state='done']) :deep(.demo-input::after) {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--demo-bg);
    border-left: 0.6ch solid currentcolor;
    transform: translateX(100%);
    animation: type-input var(--type-time) steps(var(--characters)) backwards;
  }

  .home-demo:not([data-state='done']) :deep(.demo-step) {
    animation: reveal 200ms cubic-bezier(0.23, 1, 0.32, 1) var(--at) backwards;
  }

  .home-demo:is([data-state='waiting'], [data-state='paused']) :deep(.demo-step),
  .home-demo:is([data-state='waiting'], [data-state='paused']) :deep(.demo-input::after) {
    animation-play-state: paused;
  }
}

@keyframes type-input {
  from {
    transform: translateX(0);
  }
}

@keyframes reveal {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
}
</style>
