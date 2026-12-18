import { readFileSync } from 'fs';
import { join } from 'path';
import { CODEX_HOOK_EVENTS, CodexHooksConfigSchema } from '../../src/schemas/codex-hooks.schema';
import { codexInlineHooksFile } from '../../src/utils/formats/hook-readers';

const page = readFileSync(join(__dirname, '../../docs-baseline/codex-hooks.md'), 'utf8');

/** Event names from the headings in the page's "Hooks" section. */
function documentedEvents(markdown: string): string[] {
  const section = markdown.split(/^## Hooks$/m)[1]?.split(/^## /m)[0] ?? '';
  return [...section.matchAll(/^### (.+)$/gm)].flatMap((match) =>
    match[1].split(/\s+and\s+/).filter((name) => /^[A-Z][A-Za-z]+$/.test(name))
  );
}

/** Every JSON example on the page that configures hooks. */
function documentedHookFiles(markdown: string): unknown[] {
  const files: unknown[] = [];
  for (const [, body] of markdown.matchAll(/```json\n([\s\S]*?)```/g)) {
    try {
      const parsed = JSON.parse(body) as { hooks?: unknown };
      if (parsed && typeof parsed.hooks === 'object') files.push(parsed);
    } catch {
      // Fragments such as hook input or output examples are not whole files.
    }
  }
  return files;
}

/** Every TOML example on the page that declares hooks inline, as hooks.json content. */
function documentedInlineHooks(markdown: string): unknown[] {
  return [...markdown.matchAll(/```toml\n([\s\S]*?)```/g)]
    .map(([, body]) => codexInlineHooksFile(body))
    .filter((file): file is string => file !== undefined)
    .map((file) => JSON.parse(file) as unknown);
}

describe("Codex's hooks page", () => {
  it('documents exactly the events claudelint accepts for Codex', () => {
    expect(documentedEvents(page).sort()).toEqual([...CODEX_HOOK_EVENTS].sort());
  });

  it('has hooks files and inline TOML hooks that match CodexHooksConfigSchema and use known events', () => {
    const files = documentedHookFiles(page);
    const inline = documentedInlineHooks(page);
    expect(files.length).toBeGreaterThanOrEqual(3);
    expect(inline.length).toBeGreaterThanOrEqual(3);
    for (const file of [...files, ...inline]) {
      const result = CodexHooksConfigSchema.safeParse(file);
      expect(result.success).toBe(true);
      const events = Object.keys((file as { hooks: Record<string, unknown> }).hooks);
      expect(
        events.filter((event) => !(CODEX_HOOK_EVENTS as readonly string[]).includes(event))
      ).toEqual([]);
    }
  });
});
