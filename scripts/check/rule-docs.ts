#!/usr/bin/env ts-node
/** Check registered rules without regenerating or modifying any files. */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { globSync } from 'glob';
import '../../src/rules';
import { RuleRegistry } from '../../src/utils/rules/registry';
import { auditRuleDocs } from '../audit/rule-docs';
import { generateRulePage, getCategoryDir } from '../generators/rule-page';
import { log } from '../util/logger';

const root = join(__dirname, '../../website/rules');
const expected = new Set<string>();
const errors: string[] = [];
const warnings: string[] = [];
for (const { meta } of RuleRegistry.getAllRules()) {
  const path = join(root, getCategoryDir(meta.category), meta.id + '.md');
  expected.add(path);
  const issues = auditRuleDocs(meta);
  warnings.push(...issues.warnings.map((message) => `${meta.id}: ${message}`));
  errors.push(...issues.errors.map((message) => `${meta.id}: ${message}`));
  if (issues.errors.length) continue;
  if (!existsSync(path) || readFileSync(path, 'utf8') !== generateRulePage(meta)) {
    errors.push(`${meta.id}: missing or stale page. Run npm run docs:generate`);
  }
}
for (const path of globSync('**/*.md', { cwd: root, absolute: true, ignore: 'overview.md' })) {
  if (!expected.has(path)) errors.push(`Orphaned rule page: ${path}`);
}
for (const message of warnings) log.warn(message);
for (const message of errors) log.error(message);
log.info(
  `Checked ${expected.size} rule pages. ${errors.length} errors, ${warnings.length} warnings.`
);
if (errors.length) process.exitCode = 1;
