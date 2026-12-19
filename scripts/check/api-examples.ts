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

// Compile the interface excerpts together because they reference one another.
// Compare keys as well as assignability in both directions to catch optional
// fields added, removed or renamed without changing any of the examples.
const exampleCount = programs.size;
const typesPage = 'website/api/types.md';
const reference = [
  "import type * as Public from 'claude-code-lint';",
  "import type { TargetAgent } from 'claude-code-lint';",
  "type DeprecatedRuleUsage = NonNullable<Public.LintResult['deprecatedRulesUsed']>[number];",
  'type Shape<T> = [T, keyof T];',
  'type Expect<T, U extends T> = U;',
];
let interfaceCount = 0;
for (const sample of examples(typesPage)) {
  if (!['ts', 'typescript'].includes(sample.language)) continue;
  const name = /^interface (\w+)/m.exec(sample.code)?.[1];
  if (!name) continue;
  interfaceCount++;
  reference[sample.line - 2] =
    `type Published${name} = Expect<Shape<${name}>, Shape<Public.${name}>>; ` +
    `type Documented${name} = Expect<Shape<Public.${name}>, Shape<${name}>>;`;
  sample.code.split('\n').forEach((line, index) => {
    reference[sample.line - 1 + index] = line;
  });
}
if (!interfaceCount) throw new Error(`${typesPage} has no checkable interfaces`);
programs.set(resolve(`${typesPage}.0.mts`), reference.join('\n'));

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
    `Checked ${exampleCount} examples from ${checked.size} pages, ${interfaceCount} interfaces and ${fixtures.length} consumer fixtures.`
  );
}
