/**
 * Type-check the examples readers copy. Virtual .mts files sit inside the package
 * so TypeScript resolves self-references through the published exports in dist/.
 */
import { log } from '../util/logger';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { globSync } from 'glob';
import ts from 'typescript';
import { examples } from './markdown-examples';

if (!existsSync('dist/index.d.ts')) {
  throw new Error('Run npm run build before checking the public API examples.');
}

const required = new Set(
  globSync('website/{api/*.md,development/{custom-rules*,helper-library}.md}', {
    ignore: 'website/api/schemas.md',
    posix: true,
  })
);
const pages = globSync(['website/**/*.md', 'README.md', 'CONTRIBUTING.md', '.claude-plugin/*.md'], {
  ignore: ['website/AGENTS.md', 'website/data/**', 'website/node_modules/**'],
  posix: true,
  nocase: false,
});
const checked = new Set<string>();
const programs = new Map<string, string>();
for (const file of pages) {
  for (const sample of examples(file)) {
    if (!['ts', 'typescript'].includes(sample.language)) continue;
    if (sample.labels.includes('[Signature]')) continue;
    // Type declarations and individual helper expressions are reference excerpts.
    // Always check complete imports, quick starts, every recipe and every [Example].
    if (
      !sample.labels.includes('[Example]') &&
      file !== 'website/api/recipes.md' &&
      !(required.has(file) && /^\s*import\b/m.test(sample.code)) &&
      !/['"]claude-code-lint(?:\/[^'"]*)?['"]/.test(sample.code)
    )
      continue;
    const name = resolve(`${file}.${sample.line}.mts`);
    programs.set(name, '\n'.repeat(sample.line - 1) + sample.code);
    checked.add(file);
  }
}
for (const file of required) {
  if (!checked.has(file)) throw new Error(`${file} has no checkable examples`);
}
if (!programs.size) throw new Error('No documentation examples found');

const options: ts.CompilerOptions = {
  module: ts.ModuleKind.Node20,
  target: ts.ScriptTarget.ES2022,
  types: ['node'],
  lib: ['lib.es2022.d.ts'],
  noEmit: true,
  strict: true,
  skipLibCheck: true,
};
const host = ts.createCompilerHost(options);
const { readFile, fileExists } = host;
host.readFile = (name) => programs.get(name) ?? readFile(name);
host.fileExists = (name) => programs.has(name) || fileExists(name);

const fixtures = globSync('tests/api-examples/*.ts');
const program = ts.createProgram([...programs.keys(), ...fixtures], options, host);
const diagnostics = ts.getPreEmitDiagnostics(program);
if (diagnostics.length) {
  log.error(ts.formatDiagnostics(diagnostics, host).replace(/\.md\.\d+\.mts\(/g, '.md('));
  process.exitCode = 1;
} else {
  log.info(
    `Checked ${programs.size} examples from ${checked.size} pages and ${fixtures.length} consumer fixtures.`
  );
}
