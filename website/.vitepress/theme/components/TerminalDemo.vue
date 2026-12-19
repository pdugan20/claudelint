<template>
  <div class="terminal">
    <div class="terminal-chrome">
      <div class="terminal-dots">
        <span class="dot dot-red" />
        <span class="dot dot-yellow" />
        <span class="dot dot-green" />
      </div>
      <span class="terminal-title">Terminal</span>
      <div class="terminal-dots-spacer" />
    </div>
    <div class="terminal-body">
      <div class="terminal-line"><span class="prompt">$</span> {{ command }}</div>
      <div class="terminal-results">
        <div v-for="(line, i) in outputLines" :key="i" :class="['terminal-line', line.type]">
          <!-- eslint-disable-next-line vue/no-v-html -->
          <span v-html="line.html" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Line {
  type: string;
  html: string;
}

const command = 'claudelint check-all';

const outputLines: Line[] = [
  { type: 'detail', html: 'claude-md <span class="dim">(20ms)</span>' },
  { type: 'blank', html: '&nbsp;' },
  {
    type: 'section',
    html: '<span class="underline">CLAUDE.md</span> <span class="dim">(1 error)</span>',
  },
  {
    type: 'detail',
    html: '  2  <span class="err">error</span>  Imported file not found: missing.md  <span class="rule-id">claude-md-import-missing</span>',
  },
  { type: 'blank', html: '&nbsp;' },
  {
    type: 'section',
    html: '<span class="underline">AGENTS.md</span> <span class="dim">(1 warning)</span>',
  },
  {
    type: 'detail',
    html: '  0  <span class="warn">warning</span>  File has 34010 bytes; Codex reads up to 32768  <span class="rule-id">claude-md-codex-size</span>',
  },
  { type: 'blank', html: '&nbsp;' },
  {
    type: 'summary',
    html: 'Checked 2 files across 1 category <span class="dim">(claude-md)</span> in 25ms.',
  },
  { type: 'summary', html: '<span class="err">2 problems</span> (1 error, 1 warning)' },
];
</script>

<style scoped>
/* Terminal palette (switches via CSS vars in style.css) */
.terminal {
  background: var(--cl-terminal-bg);
  border-radius: 10px;
  overflow: hidden;
  box-shadow:
    0 20px 68px rgba(0, 0, 0, 0.35),
    0 0 0 1px rgba(255, 255, 255, 0.06);
  font-family: 'SF Mono', 'Cascadia Code', 'Fira Code', 'Menlo', monospace;
  width: 100%;
  min-width: 0;
}

.terminal-chrome {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: var(--cl-terminal-chrome);
}

.terminal-dots {
  display: flex;
  gap: 8px;
  width: 60px;
}

.dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.dot-red {
  background: #e06c75;
}

.dot-yellow {
  background: #e5c07b;
}

.dot-green {
  background: #98c379;
}

.terminal-title {
  flex: 1;
  text-align: center;
  color: #5c6370;
  font-size: 0.8125rem;
  font-weight: 500;
  user-select: none;
}

.terminal-dots-spacer {
  width: 60px;
}

.terminal-body {
  padding: 20px 24px;
  font-size: 0.8125rem;
  line-height: 1.7;
  color: #abb2bf;
}

.terminal-line {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* Show the command immediately and reveal the report as one unit. */
@media (prefers-reduced-motion: no-preference) {
  .terminal-results {
    animation: show-report 200ms cubic-bezier(0.23, 1, 0.32, 1);
  }
}

@keyframes show-report {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
}

.terminal-line :deep(.prompt) {
  color: #5c6370;
  margin-right: 6px;
}

.terminal-line :deep(.err) {
  color: #e06c75;
}

.terminal-line :deep(.warn) {
  color: #e5c07b;
}

.terminal-line.section {
  color: #e5e5e5;
  font-weight: 700;
}

.terminal-line :deep(.rule-id) {
  display: inline-block;
}

.terminal-line :deep(.dim) {
  color: #5c6370;
}

.terminal-line :deep(.underline) {
  text-decoration: underline;
  color: #e5e5e5;
}

@media (max-width: 959px) {
  .terminal {
    display: none;
  }
}
</style>
