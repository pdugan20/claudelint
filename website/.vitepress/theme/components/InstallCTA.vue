<template>
  <section class="install-cta">
    <div class="install-inner">
      <h2 class="install-heading">Check your project</h2>
      <p class="install-subtitle">
        Install claudelint in your project. It checks Claude Code by default.
      </p>
      <div class="install-command">
        <code class="install-code">{{ installCommand }}</code>
        <button
          class="install-copy"
          :class="{ copied: status === 'Copied!' }"
          type="button"
          aria-live="polite"
          @click="copy"
        >
          {{ status }}
        </button>
      </div>
      <a href="/guide/getting-started#run-your-first-check" class="install-link"
        >Run your first check &rarr;</a
      >
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, onUnmounted } from 'vue';

const installCommand = 'npm install --save-dev claude-code-lint';
const status = ref('Copy');
let reset: ReturnType<typeof setTimeout>;

async function copy() {
  clearTimeout(reset);
  try {
    await navigator.clipboard.writeText(installCommand);
    status.value = 'Copied!';
  } catch {
    status.value = 'Select the text';
  }
  reset = setTimeout(() => {
    status.value = 'Copy';
  }, 2000);
}

onUnmounted(() => clearTimeout(reset));
</script>

<style scoped>
.install-cta {
  background: var(--vp-c-bg-alt);
  padding: 60px 24px 80px;
}

.install-inner {
  max-width: 480px;
  margin: 0 auto;
  text-align: center;
}

.install-heading {
  font-family: var(--cl-font-heading);
  font-size: 2rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--vp-c-text-1);
  margin: 0 0 12px;
}

.install-subtitle {
  font-size: 1rem;
  line-height: 1.6;
  color: var(--vp-c-text-2);
  margin: 0 0 32px;
}

.install-command {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  padding: 14px 16px 14px 20px;
}

@media (hover: hover) and (pointer: fine) {
  .install-command:hover {
    border-color: var(--vp-c-border);
  }
}

.install-code {
  font-family: 'SF Mono', 'Cascadia Code', 'Fira Code', 'Menlo', monospace;
  font-size: 0.9375rem;
  color: var(--vp-c-text-1);
  background: none;
  padding: 0;
  overflow-wrap: anywhere;
  text-align: left;
}

.install-copy {
  flex-shrink: 0;
  padding: 4px 12px;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 4px;
  cursor: pointer;
}

@media (hover: hover) and (pointer: fine) {
  .install-copy:hover {
    color: var(--vp-c-text-1);
    background: var(--vp-c-bg);
  }
}

.install-copy.copied {
  color: #16a34a;
  border-color: rgba(22, 163, 74, 0.3);
}

.install-link {
  display: inline-block;
  margin-top: 24px;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--vp-c-text-2);
  text-decoration: none;
}

@media (hover: hover) and (pointer: fine) {
  .install-link:hover {
    color: var(--vp-c-text-1);
  }
}
</style>
