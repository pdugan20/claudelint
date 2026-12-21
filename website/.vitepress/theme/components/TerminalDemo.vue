<script setup lang="ts">
import DemoPlayback from './DemoPlayback.vue';

const command = 'claudelint check-all';
const findings = [
  {
    category: 'claude-md',
    time: '21ms',
    file: 'CLAUDE.md',
    line: 2,
    message: 'Imported file not found: testing.md',
    rule: 'claude-md-import-missing',
    at: '900ms',
  },
  {
    category: 'skills',
    time: '16ms',
    file: '.claude/skills/deploy-staging/SKILL.md',
    line: 10,
    message: 'Referenced file not found: checklist.md',
    rule: 'skill-referenced-file-not-found',
    at: '1250ms',
  },
  {
    category: 'settings',
    time: '13ms',
    file: '.claude/settings.json',
    line: 0,
    message: 'Hook script not found: ./scripts/lint.sh',
    rule: 'hooks-missing-script',
    at: '1550ms',
  },
];
</script>

<template>
  <DemoPlayback class="terminal" label="terminal demo" autoplay>
    <div class="terminal-chrome">
      <div class="terminal-dots" aria-hidden="true">
        <span class="dot dot-red" />
        <span class="dot dot-yellow" />
        <span class="dot dot-green" />
      </div>
      <span class="terminal-title">Terminal</span>
    </div>
    <div class="terminal-body">
      <div class="terminal-line">
        <span aria-hidden="true">$ </span
        ><span class="demo-input" :style="{ '--characters': command.length }">{{ command }}</span>
      </div>
      <div class="terminal-results">
        <div
          v-for="finding in findings"
          :key="finding.rule"
          class="demo-step"
          :style="{ '--at': finding.at }"
        >
          <div>
            <strong>{{ finding.category }}</strong> ({{ finding.time }})
          </div>
          <div>
            <span class="filename">{{ finding.file }}</span> <span class="count">(1 error)</span>
          </div>
          <div class="diagnostic">
            <span class="line-number">{{ finding.line }}</span> <span class="err">error</span>
            {{ finding.message }}
            <span class="rule-id">{{ finding.rule }}</span>
          </div>
        </div>
        <div class="demo-step demo-last" style="--at: 1800ms">
          <div>
            Checked 3 files across 3 categories
            <span class="timing">(claude-md, skills, settings) in 28ms.</span>
          </div>
          <div><span class="err">3 problems</span> (3 errors, 0 warnings)</div>
        </div>
      </div>
    </div>
  </DemoPlayback>
</template>

<style scoped>
.terminal {
  --demo-bg: var(--cl-terminal-bg);
  --type-time: 800ms;
  background: var(--demo-bg);
  border-radius: 10px;
  overflow: hidden;
  box-shadow:
    0 20px 68px rgba(0, 0, 0, 0.35),
    0 0 0 1px rgba(255, 255, 255, 0.06);
  width: 100%;
  min-width: 0;
}

.terminal-chrome {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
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
  text-align: center;
  color: #abb2bf;
  font-size: 0.8125rem;
  font-weight: 500;
  user-select: none;
}

.terminal-body {
  padding: 20px 24px;
  font-size: 0.8125rem;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.terminal-line,
strong,
.filename {
  color: #e5e5e5;
}

.count {
  white-space: nowrap;
}

.timing {
  display: inline-block;
}

.filename {
  text-decoration: underline;
  text-underline-offset: 2px;
}

.demo-step {
  margin-top: 1.4em;
}

.diagnostic {
  padding-left: 1ch;
}

.line-number {
  display: inline-block;
  width: 2ch;
  text-align: right;
  margin-right: 1ch;
}

.diagnostic .err {
  margin-right: 1ch;
}

.rule-id {
  display: block;
  padding-left: 11ch;
  color: #a8a69d;
}

.err {
  color: #f87171;
}

@media (max-width: 639px) {
  .terminal-body {
    padding: 16px;
    font-size: 0.75rem;
  }

  .demo-step {
    margin-top: 1em;
  }

  .diagnostic,
  .rule-id {
    padding-left: 0;
  }

  .line-number,
  .diagnostic .err {
    margin: 0;
  }
}
</style>
