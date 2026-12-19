<template>
  <section class="prompt-demo-section">
    <div class="prompt-demo-header">
      <span class="prompt-demo-eyebrow">Claude Code and Codex</span>
      <h2 class="prompt-demo-title">Run checks in your agent</h2>
      <p class="prompt-demo-subtitle">
        <a href="/integrations/claude-code-plugin" class="prompt-demo-link">Install the plugin</a>
        to check the same project from a session. Try these examples with the
        <a href="/guide/configuration#targets" class="prompt-demo-link">instruction readers</a>
        you use.
      </p>
    </div>
    <div class="prompt-demo-examples">
      <article>
        <h3 class="cc-version">Claude Code</h3>
        <code class="cc-prompt-line">/claudelint:validate-instructions</code>
        <p class="prompt-demo-subtitle">
          If CLAUDE.md exceeds the default 40,000-character limit, move instructions that only apply
          to certain files into
          <a href="/guide/troubleshooting#file-exceeds-size-limit" class="prompt-demo-link"
            >path-scoped rules</a
          >.
        </p>
      </article>
      <article>
        <h3 class="cc-version">Codex</h3>
        <code class="cc-prompt-line">$validate-instructions</code>
        <p class="prompt-demo-subtitle">
          If AGENTS.md files on a path exceed the
          <a href="/rules/claude-md/claude-md-codex-size" class="prompt-demo-link"
            >combined 32 KiB limit</a
          >, remove repeated guidance so the most specific instructions fit.
        </p>
      </article>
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
  margin-bottom: 48px;
  max-width: 640px;
}

.prompt-demo-eyebrow {
  display: block;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #6e6c64;
  margin-bottom: 12px;
}

.prompt-demo-title {
  font-family: var(--cl-font-heading);
  font-size: 2.25rem;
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

.prompt-demo-examples {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 48px;
  max-width: 920px;
}

.cc-version {
  color: #e5e5e5;
  font-weight: 700;
}

.cc-prompt-line {
  display: block;
  font-family: 'SF Mono', 'Cascadia Code', 'Fira Code', 'Menlo', monospace;
  font-size: 0.875rem;
  line-height: 1.6;
  color: #e5e5e5;
  padding: 10px 0;
  overflow-wrap: anywhere;
}

@media (max-width: 760px) {
  .prompt-demo-examples {
    grid-template-columns: minmax(0, 1fr);
    gap: 32px;
  }

  .prompt-demo-title {
    font-size: 1.75rem;
  }
}
</style>
