/**
 * Tests for lsp-server-name-too-short rule
 */

import { ClaudeLintRuleTester } from '../../helpers/rule-tester';
import { rule } from '../../../src/rules/lsp/lsp-server-name-too-short';

const ruleTester = new ClaudeLintRuleTester();

describe('lsp-server-name-too-short', () => {
  it('counts one character for each Unicode code point at the boundary', async () => {
    const glyph = '\u{1F4CA}';
    const filePath = '.claude/lsp.json';
    const sample = (n: number) => ({
      filePath,
      options: { minLength: 10 },
      content: JSON.stringify({ [glyph.repeat(n)]: { command: 'demo' } }),
    });
    await ruleTester.run('lsp-server-name-too-short', rule, {
      valid: [sample(10)],
      invalid: [{ ...sample(9), errors: [{ message: '9/10 characters' }] }],
    });
  });

  it('should pass validation tests', async () => {
    await ruleTester.run('lsp-server-name-too-short', rule, {
      valid: [
        {
          filePath: '.claude/lsp.json',
          content: JSON.stringify({
            'typescript-language-server': {
              command: 'typescript-language-server',
              extensionToLanguage: { '.ts': 'typescript' },
            },
          }),
        },
        {
          filePath: '.claude/lsp.json',
          options: { minLength: 5 },
          content: JSON.stringify({
            'ts-ls': {
              command: 'ts-ls',
              extensionToLanguage: { '.ts': 'typescript' },
            },
          }),
        },
        {
          filePath: 'other.json',
          content: JSON.stringify({
            a: { command: 'test', extensionToLanguage: { '.ts': 'typescript' } },
          }),
        },
      ],
      invalid: [
        {
          filePath: '.claude/lsp.json',
          content: JSON.stringify({
            a: {
              command: 'test',
              extensionToLanguage: { '.ts': 'typescript' },
            },
          }),
          errors: [{ message: 'Server name too short (1/2 characters): "a"' }],
        },
        {
          filePath: '.claude/lsp.json',
          options: { minLength: 10 },
          content: JSON.stringify({
            'short': {
              command: 'test',
              extensionToLanguage: { '.ts': 'typescript' },
            },
          }),
          errors: [{ message: 'Server name too short (5/10 characters): "short"' }],
        },
      ],
    });
  });
});
