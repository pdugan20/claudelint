<template>
  <section id="codex" class="codex-section" aria-labelledby="codex-title" tabindex="-1">
    <div class="codex-inner">
      <div class="codex-copy">
        <h2 id="codex-title">Lint AGENTS.md for Codex</h2>
        <p>
          <a href="/guide/configuration#targets">Enable Codex</a> to check AGENTS.md on its own or
          alongside CLAUDE.md. The same CLI checks your skills, hooks, MCP servers, and plugins.
        </p>
        <p>
          Run <code>$validate-instructions</code> in your session with the
          <a href="/integrations/claude-code-plugin#in-codex">Codex plugin</a>.
        </p>
      </div>
      <figure>
        <dl>
          <div>
            <dt>AGENTS.md</dt>
            <dd>24 KiB</dd>
          </div>
          <div>
            <dt>src/AGENTS.md</dt>
            <dd>12 KiB</dd>
          </div>
          <div class="total">
            <dt>Combined</dt>
            <dd>36 KiB</dd>
          </div>
        </dl>
        <figcaption>
          In <code>src/</code>, Codex combines both files. claudelint warns that you’re 4 KiB over
          the <a href="/rules/claude-md/claude-md-codex-size">default 32 KiB limit</a>.
        </figcaption>
      </figure>
    </div>
  </section>
</template>

<style scoped>
.codex-section {
  padding: clamp(60px, 7vw, 96px) 24px;
  scroll-margin-top: var(--vp-nav-height);
  color: var(--vp-c-text-2);
}

.codex-inner {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: clamp(48px, 6vw, 96px);
  max-width: 960px;
  margin: 0 auto;
  align-items: center;
}

h2 {
  color: var(--vp-c-text-1);
  font-family: var(--cl-font-heading);
  font-size: clamp(1.75rem, 3vw, 2.25rem);
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.15;
  text-wrap: balance;
}

p {
  margin-top: 16px;
  font-size: 1.05rem;
  line-height: 1.6;
}

code {
  font-size: 0.9em;
  white-space: nowrap;
}

figcaption a {
  white-space: nowrap;
}

a {
  color: var(--vp-c-text-1);
  text-decoration: underline;
  text-underline-offset: 3px;
}

figure {
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-alt);
  border-radius: 10px;
  padding: 24px;
  margin: 0;
  font-size: 0.875rem;
}

dl {
  font-family: var(--vp-font-family-mono);
  line-height: 1.7;
}

dl div {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.total {
  border-top: 1px solid var(--vp-c-divider);
  margin-top: 12px;
  padding-top: 12px;
  color: var(--vp-c-text-1);
  font-weight: 600;
}

figcaption {
  line-height: 1.6;
  margin-top: 16px;
}

@media (max-width: 759px) {
  .codex-inner {
    max-width: 480px;
    grid-template-columns: minmax(0, 1fr);
    gap: 32px;
  }
}
</style>
