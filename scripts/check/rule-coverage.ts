#!/usr/bin/env ts-node
/** Require both sides of the rule contract, even when cases span several tests. */
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { globSync } from 'glob';
import ts from 'typescript';
import '../../src/rules';
import { RuleRegistry } from '../../src/utils/rules/registry';
import { getCategoryDir } from '../generators/rule-page';
import { log } from '../util/logger';

export function missingCases(source: string, id: string): string[] {
  const tree = ts.createSourceFile('rule.test.ts', source, ts.ScriptTarget.Latest, true);
  const missing = new Set(['valid', 'invalid']);
  function visit(node: ts.Node): void {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === 'run'
    ) {
      const [name, , cases] = node.arguments;
      if (
        name &&
        (ts.isStringLiteral(name) ? name.text === id : name.getText(tree) === 'rule.meta.id') &&
        cases &&
        ts.isObjectLiteralExpression(cases)
      ) {
        for (const item of cases.properties) {
          if (!ts.isPropertyAssignment(item) || !ts.isIdentifier(item.name)) continue;
          const value = item.initializer;
          // Mapping literal cases to temporary fixture paths preserves the case count.
          const array =
            ts.isCallExpression(value) &&
            ts.isPropertyAccessExpression(value.expression) &&
            value.expression.name.text === 'map'
              ? value.expression.expression
              : value;
          if (ts.isArrayLiteralExpression(array) && array.elements.length)
            missing.delete(item.name.text);
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return [...missing];
}

function main(): void {
  const root = join(__dirname, '../../tests/rules');
  const files = new Set(globSync('**/*.test.ts', { cwd: root, absolute: true }));
  const errors: string[] = [];
  const rules = RuleRegistry.getAllRules();
  for (const { meta } of rules) {
    const file = join(root, getCategoryDir(meta.category), meta.id + '.test.ts');
    files.delete(file);
    if (!existsSync(file)) {
      errors.push(`${meta.id}: missing ${relative(root, file)}`);
    } else if (!meta.deprecated) {
      for (const kind of missingCases(readFileSync(file, 'utf8'), meta.id)) {
        errors.push(`${meta.id}: missing ${kind} cases in ruleTester.run()`);
      }
    }
  }
  for (const file of files) errors.push(`Orphaned rule test: ${relative(root, file)}`);
  for (const error of errors) log.error(error);
  if (errors.length) process.exitCode = 1;
  else log.bracket.success(`Checked test coverage for ${rules.length} rules.`);
}

if (require.main === module) main();
