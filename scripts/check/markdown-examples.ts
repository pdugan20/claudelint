import { readFileSync } from 'node:fs';
import MarkdownIt from 'markdown-it';

export const markdown = new MarkdownIt({ html: true });

/** Read real fences, including indented examples inside Markdown lists. */
export function examples(file: string) {
  const tokens = markdown.parse(readFileSync(file, 'utf8'), {});
  return tokens
    .filter((token) => token.type === 'fence')
    .map((token) => {
      const [language, ...labels] = token.info.trim().split(/\s+/);
      return { file, line: token.map![0] + 2, language, labels, code: token.content };
    });
}
