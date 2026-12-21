<script setup lang="ts">
import { computed, ref } from 'vue';
import DemoPlayback from './DemoPlayback.vue';

const examples = [
  {
    label: 'Missing import',
    prompt: 'Can you fix my CLAUDE.md?',
    skill: 'validate-instructions',
    command: 'validate-claude-md',
    file: 'CLAUDE.md',
    rule: 'claude-md-import-missing',
    problem: 'Imported file not found: testing.md',
    answer:
      'The testing guide moved to docs/. I changed @testing.md to @docs/testing.md on line 2 and ran the check again.',
    rechecked: true,
  },
  {
    label: 'Broken skill',
    prompt: 'Why is deploy-staging failing?',
    skill: 'validate-skills',
    command: 'validate-skills',
    file: '.claude/skills/deploy-staging/SKILL.md',
    rule: 'skill-referenced-file-not-found',
    problem: 'Referenced file not found: checklist.md',
    answer:
      'The skill links to checklist.md on line 10. I found it in references/. Want me to update the link and check the skill again?',
  },
  {
    label: 'File size',
    prompt: 'Can you shorten my CLAUDE.md?',
    skill: 'optimize-instructions',
    command: 'validate-claude-md --verbose',
    file: 'CLAUDE.md',
    rule: 'claude-md-size',
    problem: 'File has 42000 characters (limit 40000)',
    answer:
      'The testing section takes up 4,200 characters. Want me to move it to .claude/rules/testing.md and scope it to test files?',
  },
];

const selected = ref<number>();
const example = computed(() => examples[selected.value ?? 0]);
</script>

<template>
  <section class="prompt-demo-section" aria-labelledby="plugin-title">
    <div class="prompt-demo-header">
      <span class="prompt-demo-eyebrow">Claude Code plugin</span>
      <h2 id="plugin-title" class="prompt-demo-title">More than a linter</h2>
      <p class="prompt-demo-subtitle">
        Install the
        <a href="/integrations/claude-code-plugin#in-claude-code" class="prompt-demo-link"
          >claudelint plugin</a
        >
        and ask Claude to trace a broken import, find out why a skill failed, or trim a long
        CLAUDE.md.
      </p>
    </div>

    <DemoPlayback
      :key="selected"
      class="prompt-demo-terminal"
      label="Claude Code demo"
      :autoplay="selected === undefined"
    >
      <div class="cc-header-row">
        <!-- Clawd mascot — 18×5 pixel grid from Unicode block art -->
        <svg
          class="cc-crab"
          viewBox="0 0 18 5"
          preserveAspectRatio="none"
          shape-rendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="3" y="0" width="12" height="1" fill="currentColor" />
          <rect x="3" y="1" width="2" height="1" fill="currentColor" />
          <rect x="6" y="1" width="6" height="1" fill="currentColor" />
          <rect x="13" y="1" width="2" height="1" fill="currentColor" />
          <rect x="1" y="2" width="16" height="1" fill="currentColor" />
          <rect x="3" y="3" width="12" height="1" fill="currentColor" />
          <rect x="4" y="4" width="1" height="1" fill="currentColor" />
          <rect x="6" y="4" width="1" height="1" fill="currentColor" />
          <rect x="11" y="4" width="1" height="1" fill="currentColor" />
          <rect x="13" y="4" width="1" height="1" fill="currentColor" />
        </svg>
        <div>
          <strong>Claude Code</strong>
          <div class="cc-path">~/my-project</div>
        </div>
      </div>

      <div class="cc-prompt-line">
        <span class="cc-prompt-chevron" aria-hidden="true">❯</span>
        <span class="demo-input" :style="{ '--characters': example.prompt.length }">{{
          example.prompt
        }}</span>
      </div>

      <div class="cc-response">
        <div class="demo-step tool" style="--at: 1100ms">
          <strong>Skill</strong>(claudelint:{{ example.skill }})
        </div>
        <div class="demo-step tool" style="--at: 1520ms">
          <strong>Bash</strong>(claudelint {{ example.command }})
        </div>
        <div class="demo-step output" style="--at: 1840ms">
          <div>{{ example.file }}</div>
          <span :class="example.rule === 'claude-md-size' ? 'warn' : 'err'">{{
            example.rule
          }}</span>
          <div>{{ example.problem }}</div>
        </div>
        <div class="demo-step demo-last tool" style="--at: 2100ms">
          {{ example.answer }}
          <div v-if="example.rechecked" class="passed">✓ All checks passed!</div>
        </div>
      </div>
    </DemoPlayback>

    <div class="cc-examples" role="group" aria-label="Claude Code examples">
      <button
        v-for="(item, i) in examples"
        :key="item.skill"
        type="button"
        :aria-pressed="item === example"
        @click="selected = i"
      >
        {{ item.label }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.prompt-demo-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: #1e1b18;
  padding: clamp(56px, 7vw, 96px) 24px;
}

.prompt-demo-header {
  text-align: center;
  margin-bottom: 40px;
  max-width: 640px;
}

.prompt-demo-eyebrow {
  display: block;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #a8a69d;
  margin-bottom: 12px;
}

.prompt-demo-title {
  font-family: var(--cl-font-heading);
  font-size: 2.25rem;
  line-height: 1.15;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: #e5e5e5;
  margin: 0 0 12px;
}

.prompt-demo-subtitle {
  font-size: 1.05rem;
  line-height: 1.6;
  color: #a8a69d;
  margin: 0;
  max-width: 640px;
}

.prompt-demo-link {
  color: #a8a69d;
  text-decoration: underline;
  text-underline-offset: 2px;
}

@media (hover: hover) and (pointer: fine) {
  .prompt-demo-link:hover {
    color: #e5e5e5;
  }
}

.prompt-demo-terminal {
  --demo-bg: #1e1b18;
  --type-time: 1000ms;
  width: 100%;
  max-width: 704px;
  min-height: 320px;
  font-size: 0.875rem;
  line-height: 1.6;
  color: #e5e5e5;
  overflow-wrap: anywhere;
}

.cc-header-row {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}

.cc-crab {
  color: #da7756;
  width: 81px;
  height: 45px;
  flex-shrink: 0;
}

.cc-path,
.cc-prompt-chevron {
  color: #a8a69d;
}

.cc-prompt-line {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 16px;
}

.cc-response {
  font-size: 0.8125rem;
  line-height: 1.7;
}

.tool {
  position: relative;
  padding-left: 16px;
  margin-top: 8px;
}

.tool::before {
  content: '';
  position: absolute;
  top: 0.55em;
  left: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #98c379;
}

.output {
  padding-left: 20px;
  margin-top: 4px;
  color: #abb2bf;
}

.err {
  color: #e06c75;
}

.passed {
  color: #98c379;
  margin-top: 4px;
}

.warn {
  color: #e5c07b;
}

.cc-examples {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  column-gap: 24px;
  font-size: 0.875rem;
  color: #a8a69d;
}

.cc-examples button {
  padding: 10px 0;
}

.cc-examples button[aria-pressed='true'] {
  color: #e5e5e5;
  text-decoration: underline;
  text-underline-offset: 6px;
}

@media (hover: hover) and (pointer: fine) {
  .cc-examples button:hover {
    color: #e5e5e5;
  }
}

@media (max-width: 639px) {
  .prompt-demo-title {
    font-size: 1.75rem;
  }
  .prompt-demo-terminal {
    font-size: 0.8125rem;
    min-height: 380px;
  }
  .cc-response {
    font-size: 0.75rem;
  }
  .cc-examples {
    column-gap: 14px;
    font-size: clamp(0.75rem, 3.6vw, 0.8125rem);
  }
}
</style>
