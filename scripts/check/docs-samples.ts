/** Check the source readers copy, without evaluating commands from Markdown. */
import { existsSync, readFileSync } from 'node:fs';
import { Command } from 'commander';
import { globSync } from 'glob';
import { z } from 'zod';
import '../../dist/rules';
import { OUTPUT_FORMATS } from '../../dist/utils/reporting/reporting';
import { registerCommands } from '../../dist/cli/commands';
import { RuleRegistry } from '../../dist/utils/rules/registry';
import { validateConfig } from '../../dist/utils/config/types';
import { markdown, examples } from './markdown-examples';
import { log } from '../util/logger';
import { checkScenarios } from './docs-scenarios';

const cli = new Command();
registerCommands(cli);
const problems = new Set<string>();
let commands = 0;
let configs = 0;

function custom(id: string): boolean {
  return /^[a-z0-9-]+$/.test(id) && existsSync(`.claudelint/rules/${id}.ts`);
}

function checkOptions(where: string, id: string, options: unknown): void {
  const schema = RuleRegistry.get(id)?.schema;
  if (!schema) {
    if (!custom(id)) problems.add(`${where}: ${id} has no options schema`);
    return;
  }
  // A regular Zod object silently strips unknown keys, hiding misspellings.
  const result = (schema instanceof z.ZodObject ? schema.strict() : schema).safeParse(options);
  if (!result.success) problems.add(`${where}: invalid ${id} options: ${result.error.message}`);
}

function checkConfig(where: string, config: Record<string, unknown>): void {
  if (!config || typeof config !== 'object' || Array.isArray(config)) return;
  for (const issue of validateConfig(config)) {
    if (issue.severity === 'error' && !(issue.ruleId && custom(issue.ruleId))) {
      problems.add(`${where}: ${issue.message}`);
    }
  }
  if (config.rules && typeof config.rules === 'object' && !Array.isArray(config.rules)) {
    for (const [id, value] of Object.entries(config.rules)) {
      if (!['error', 'warn', 'off'].includes(value?.severity ?? value)) {
        problems.add(`${where}: invalid severity for ${id}`);
      }
      if (value?.options !== undefined) checkOptions(where, id, value.options);
    }
  }
  if (Array.isArray(config.overrides)) {
    for (const override of config.overrides) checkConfig(where, override);
  }
}

function checkJson(where: string, code: string): void {
  try {
    const value = JSON.parse(code);
    if (
      value &&
      typeof value === 'object' &&
      ('rules' in value ||
        'targets' in value ||
        'overrides' in value ||
        'instructionFiles' in value)
    ) {
      checkConfig(where, value);
    }
    if (value?.claudelint) checkConfig(where, value.claudelint);
    configs++;
  } catch (error) {
    problems.add(`${where}: ${error}`);
  }
}

function checkCommand(where: string, line: string): void {
  // Include shell examples, package.json scripts and workflow run steps.
  // Both the plugin launcher and standalone Git/CI examples use the installed CLI.
  const commandLine = line
    .replace('node "${CLAUDE_PLUGIN_ROOT}/.claude-plugin/scripts/claudelint.js"', 'claudelint')
    .replace('node ./node_modules/claude-code-lint/bin/claudelint', 'claudelint');
  const match = commandLine.match(
    /(?:^|run:\s*|["']|&&\s*)(?:\$ )?(npx (?:--no(?:-install)? (?:-- )?)?|npm exec --no -- |node bin\/)?(?:claudelint|claude-code-lint)(?:\s+|$)([^|;&\n]*)/
  );
  if (!match) return;
  const [, launcher, input] = match;
  const args = input.split(/\s+#/)[0].replace(/["',]/g, '').trim().split(/\s+/);
  const name = args[0];
  // With a bare --no, npm can consume a leading flag such as --version itself.
  if (launcher === 'npx --no ' && name.startsWith('-')) {
    problems.add(
      `${where}: use npm exec --no -- claudelint ${name} to pass the flag to claudelint`
    );
    return;
  }
  if (!name || ['--version', '-V', '-h', '--help', 'help'].includes(name) || name.includes('<'))
    return;
  const cmd = cli.commands.find(
    (command) => command.name() === (name.startsWith('-') ? 'check-all' : name)
  );
  if (!cmd) {
    problems.add(`${where}: unknown command ${name}`);
    return;
  }
  commands++;
  const flags = new Set(cmd.options.flatMap((option) => [option.short, option.long]));
  for (const [i, arg] of args.entries()) {
    const [flag, value] = arg.split('=');
    if (/^--?[a-z]/i.test(flag) && !['-h', '--help'].includes(flag) && !flags.has(flag)) {
      problems.add(`${where}: ${cmd.name()} does not accept ${flag}`);
    }
    if (cmd.name() === 'check-all' && flag === '--format') {
      const format = value ?? args[i + 1];
      if (format && /^[a-z-]+$/.test(format) && !OUTPUT_FORMATS.some((name) => name === format)) {
        problems.add(`${where}: unknown check-all format ${format}`);
      }
    }
    if (flag === '--rule' || (name === 'explain' && i === 0)) {
      const id = (value ?? args[i + 1] ?? '').split(':')[0];
      if (/^[\w-]+$/.test(id) && !RuleRegistry.exists(id) && !custom(id)) {
        problems.add(`${where}: unknown rule ${id}`);
      }
    }
  }
}

// Keep reference tables in sync even when a flag appears in no examples.
function checkReference(): void {
  const file = 'website/guide/cli-reference.md';
  const sections = readFileSync(file, 'utf8').split(/^#{2,3} /m);
  const shared = sections.find((section) => section.startsWith('Individual Validators\n'));
  const validators = cli.commands.filter(
    (c) => c.name().startsWith('validate-') && c.name() !== 'validate-config'
  );
  const rows = new Map(
    [...(shared?.matchAll(/^\| `(validate-[\w-]+)`.*$/gm) ?? [])].map((match) => [
      match[1],
      match[0],
    ])
  );
  for (const name of rows.keys()) {
    if (!validators.some((command) => command.name() === name))
      problems.add(`${file}: unknown validator ${name}`);
  }
  for (const command of cli.commands) {
    const name = command.name();
    const validator = validators.includes(command);
    const section = validator ? shared : sections.find((text) => text.startsWith(name + '\n'));
    if (!section) {
      problems.add(`${file}: no reference section for ${name}`);
      continue;
    }
    if (validator && !rows.has(name)) problems.add(`${file}: missing validator row for ${name}`);
    const table = [...section.matchAll(/^\| `(?:-\w, )?(--[\w-]+)/gm)].map((match) => match[1]);
    // Some commands document a single option inline. Each validator has one
    // row for its extra flags in addition to the shared options table.
    const inline = validator ? (rows.get(name) ?? '') : table.length ? '' : section;
    const documented = new Set([
      ...table,
      ...Array.from(inline.matchAll(/`(--[\w-]+)/g), (match) => match[1]),
    ]);
    const expected = new Set(command.options.map((option) => option.long));
    for (const flag of expected) {
      if (!flag || documented.has(flag)) continue;
      const common = validator && validators.every((c) => c.options.some((o) => o.long === flag));
      problems.add(`${file}: ${common ? 'shared validator options' : name} missing ${flag}`);
    }
    for (const flag of documented) {
      if (!expected.has(flag)) problems.add(`${file}: ${name} no longer accepts ${flag}`);
    }
  }
}

// Check the same examples for the site and the plugin. A successful --help
// exit alone can mean Commander displayed root help for an unknown command.
const skillsOnly = process.argv.includes('--skills-only');
const skills = globSync('skills/*/SKILL.md', { posix: true, nocase: false });
if (!skills.length) throw new Error('No bundled skills found');
const files = [
  ...skills,
  ...globSync('skills/*/references/**/*.md', { posix: true, nocase: false }),
];
if (!skillsOnly) {
  checkReference();
  files.push(
    ...globSync(
      [
        'website/{guide,api,development,validators,integrations,rules}/**/*.md',
        'website/{index,public/setup-guide,data/file-types}.md',
        'README.md',
        'CONTRIBUTING.md',
        '.claude-plugin/{README,DEVELOPMENT}.md',
      ],
      { posix: true, nocase: false }
    )
  );
}

for (const file of files) {
  const before = commands;
  for (const { language, code, line } of examples(file)) {
    if (language === 'json') checkJson(`${file}:${line}`, code);
    if (['sh', 'shell', 'bash', 'yaml', 'yml', 'json', 'console'].includes(language)) {
      code
        .replace(/\\\n\s*/g, ' ')
        .split('\n')
        .forEach((text, index) => checkCommand(`${file}:${line + index}`, text.trim()));
    }
  }
  for (const token of markdown.parse(readFileSync(file, 'utf8'), {})) {
    for (const child of token.children ?? []) {
      if (child.type === 'code_inline')
        checkCommand(`${file}:${(token.map?.[0] ?? 0) + 1}`, child.content);
    }
  }
  if (skills.includes(file) && commands === before) {
    problems.add(`${file}: no recognized CLI examples in bundled skill`);
  }
}
if (!skillsOnly) {
  for (const file of ['.claudelintrc.json', '.claudelintrc.example.json']) {
    checkJson(file, readFileSync(file, 'utf8'));
  }
  for (const rule of RuleRegistry.getAll()) {
    for (const example of rule.docs?.optionExamples ?? []) {
      checkOptions(`src/rules/${rule.id}`, rule.id, example.config);
    }
  }
  if (!commands || !configs) throw new Error('No CLI or JSON examples found');
}
if (problems.size) {
  for (const message of problems) log.error(message);
  process.exitCode = 1;
} else {
  if (!skillsOnly) checkScenarios();
  log.info(
    `Checked ${commands} CLI examples and ${configs} JSON samples, including ${skills.length} bundled skills.`
  );
}
