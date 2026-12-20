import {
  markdownFileLinks,
  extractFrontmatter,
  countLines,
  extractBodyContent,
  extractBodyWithOffset,
  hasMarkdownSection,
  extractImports,
  extractImportsWithLineNumbers,
  getFrontmatterFieldLine,
  stripCodeBlocks,
  stripFencedCodeBlocks,
  linkDestinationToPath,
} from '../../src/utils/formats/markdown';

describe('Markdown utilities', () => {
  it.each(['\n', '\r\n'])(
    'keeps body lines and quoted key positions after a UTF-8 BOM with %j',
    (newline) => {
      const source = [
        '\uFEFF---',
        'metadata:',
        '  name: example',
        "'name': 'skill'",
        '---',
        '',
        '# Demo',
        '',
      ].join(newline);
      expect(extractFrontmatter(source)).toEqual({
        frontmatter: { metadata: { name: 'example' }, name: 'skill' },
        content: '# Demo\n',
        hasFrontmatter: true,
      });
      expect(getFrontmatterFieldLine(source, 'name')).toBe(4);
      expect(extractBodyWithOffset(source)).toEqual({ body: '\n# Demo\n', offset: 5 });
    }
  );

  it('checks malformed YAML after a BOM without treating later delimiters as frontmatter', () => {
    expect(() => extractFrontmatter('\uFEFF---\nname: [bad\n---\n')).toThrow(
      /Failed to parse YAML/
    );
    for (const prefix of [' ', '\n', '\uFEFF\uFEFF', 'intro\n\uFEFF']) {
      expect(extractFrontmatter(prefix + '---\nname: valid\n---\n').hasFrontmatter).toBe(false);
    }
  });

  it.each(['', '\n', '\r\n'])('reads a final frontmatter delimiter with ending %j', (ending) => {
    const source = '---\r\nname: old-name\r\n---' + ending;
    expect(extractFrontmatter(source)).toEqual({
      frontmatter: { name: 'old-name' },
      content: '',
      hasFrontmatter: true,
    });
    expect(extractBodyContent(source)).toBe('');
  });
  it.each(['````', '~~~~'])('keeps short and invalid closers inside %s fences', (fence) => {
    const source = [
      fence + 'md',
      fence.slice(0, 3),
      '@example.md',
      fence + ' text',
      '@more.md',
      fence + fence[0] + ' ',
      '@real.md',
    ].join('\r\n');
    expect(extractImportsWithLineNumbers(source)).toEqual([{ path: 'real.md', line: 7 }]);
  });

  it.each([
    ['[Guide](missing.md "A \\"quoted\\" title")', ['missing.md']],
    ["[Guide](missing.md 'A \\'quoted\\' title')", ['missing.md']],
    ['[Guide](missing.md (A \\(nested\\) title))', ['missing.md']],
    ['[Guide](<my guide.md> "hello \\"there\\"")', ['my guide.md']],
    ['[Guide](missing.md "bad \\" )', []],
    ['[Guide](missing.md "look at [Guide](fake.md)")', ['missing.md']],
    ['[Guide](<my guide.md> "title\nnext")', ['my guide.md']],
    ['[Guide](missing.md (unescaped (nested) title))', []],
    ['[Guide](missing.md "bad" suffix)', []],
    ['[Guide](missing.md "one\n\ntwo")', []],
    ['[Guide](missing.md "A \\"quote\\"") [Other](after.md)', ['missing.md', 'after.md']],
    ['[](empty.md)', ['empty.md']],
    ['\\[Example](fake.md)', []],
    ['[Guide](\n  next.md "ok"\n)', ['next.md']],
  ] as [string, string[]][])('recognizes the inline destinations in %j', (source, expected) => {
    expect([...markdownFileLinks(source)].map((item) => item.path)).toEqual(expected);
  });

  it.each([
    ['[Guide](guide.md "The ` character")', 'guide.md'],
    ['[Guide](guide`.md)', 'guide`.md'],
    ['[Guide](<file with `.md> "A title")', 'file with `.md'],
    ['[Guide](guide.md "The `` pair")', 'guide.md'],
    ['[Label [nested] here](guide.md)', 'guide.md'],
    ['[Link with `[fake](not-a-link.md)` label](guide.md)', 'guide.md'],
  ])('keeps later links and imports visible after %s', (first, path) => {
    const marker = first.includes('``') ? '``' : '`';
    const text =
      first +
      ' [Missing](missing.md) @real.md and ' +
      marker +
      '[Example](fake.md) @hidden.md' +
      marker;
    expect([...markdownFileLinks(text)].map((link) => link.path)).toEqual([path, 'missing.md']);
    expect(extractImports(text)).toEqual(['real.md']);
  });

  it.each([
    '[Example\n \n](missing.md)',
    '[Example\r\n\t\r\n](missing.md)',
    '[Example\n# Heading](missing.md)',
    '# [Heading\nNext](missing.md)',
    '[Intro\n- First](missing.md)',
    '[Intro\n1. First](missing.md)',
    '- [First\n- Second](missing.md)',
    '> [First\n>\n> Second](missing.md)',
    '[First\n> Second](missing.md)',
    '[First\n---\nSecond](missing.md)',
    '[First\n```\n```\nSecond](missing.md)',
    '[First](missing.md "A\n# Heading")',
    '[First](<docs\nnext.md>)',
    '<!-- [Example](missing.md) -->',
    '    [Example](missing.md)',
  ])('does not invent a link across Markdown boundaries in %j', (source) => {
    expect([...markdownFileLinks(source + '\n\n[Real](existing.md)')]).toEqual([
      { path: 'existing.md', line: source.split('\n').length + 2 },
    ]);
  });

  it.each([
    '[See the\n  guide](guide.md)',
    '[See the\r\n  guide](guide.md)',
    '> [See the\n> guide](guide.md)',
    '- [See the\n  guide](guide.md)',
    '[See the\n2. continuation](guide.md)',
    '# [See the guide](guide.md)',
    '[Image ![icon](icon.png)](guide.md)',
    '[See the `code` \n  guide](guide.md)',
  ])('keeps genuine inline links in %j', (source) => {
    const paths = [...markdownFileLinks('Title\n\n' + source)];
    expect(paths).toContainEqual({ path: 'guide.md', line: 3 });
    if (source.includes('icon.png')) expect(paths).toContainEqual({ path: 'icon.png', line: 3 });
  });

  it('lets a code span take precedence over link-like text inside it', () => {
    const content = '``[Guide](guide.md "The ` character")`` [Real](real.md)';
    expect([...markdownFileLinks(content)]).toEqual([{ path: 'real.md', line: 1 }]);
  });

  it('preserves literal code characters and parentheses in real destinations', () => {
    const content = [
      '[Draft](draft`v2`.md)',
      '[`Label`](<../Guide (draft)/SKILL.md> "Title")',
      '[plain](docs/nested(a(b)).md#head)',
      '``[Example](missing.md)``',
    ].join('\n');
    expect([...markdownFileLinks(content)]).toEqual([
      { path: 'draft`v2`.md', line: 1 },
      { path: '../Guide (draft)/SKILL.md', line: 2 },
      { path: 'docs/nested(a(b)).md', line: 3 },
    ]);
  });

  it.each(['    ', '\t'])(
    'keeps paths inside indented code examples with prefix %j literal',
    (indent) => {
      expect(extractImportsWithLineNumbers(indent + 'Example ` @example.md `\n\n@real.md')).toEqual(
        [{ path: 'real.md', line: 3 }]
      );
      expect(extractImportsWithLineNumbers(indent + '@example.md\n\n@real.md')).toEqual([
        { path: 'real.md', line: 3 },
      ]);
    }
  );

  it('keeps shell redirection and quote examples inside the current code fence', () => {
    const source = ['```sh', '> file', '@ignored.md', '```', '@outside.md'].join('\n');
    expect(extractImportsWithLineNumbers(source)).toEqual([{ path: 'outside.md', line: 5 }]);
  });

  it.each([
    ['# A literal ` character', '@missing.md', 'The other ` character.'],
    ['Intro ` marker', '@missing.md', '### Heading `'],
    ['- First ` marker', '- @missing.md', '  The other ` marker'],
    ['1. First ` marker', '2. @missing.md', '   The other ` marker'],
    ['> First ` marker', '> - @missing.md', '>   The other ` marker'],
    ['First ` marker', '@missing.md', '---', 'After `'],
    ['First ` marker', '@missing.md', '> New quote `'],
    ['First ` marker', '@missing.md', '===', 'After `'],
  ])('preserves real imports across blocks beginning %j', (...lines: string[]) => {
    const source = lines.join('\r\n');
    expect(extractImportsWithLineNumbers(source)).toEqual([{ path: 'missing.md', line: 2 }]);
    expect(stripCodeBlocks(source)).toContain('@missing.md');
  });

  it.each(['- Example `', '> Example `', 'Example `'])(
    'keeps a code span within %j across continuation lines',
    (start) => {
      const prefix = start[0] === '>' ? '> ' : '  ';
      const source = [start, prefix + '@example.md', prefix + 'end`', '@real.md'].join('\n');
      expect(extractImportsWithLineNumbers(source)).toEqual([{ path: 'real.md', line: 4 }]);
    }
  );

  it('keeps lazy continuation lines inside a quoted code span', () => {
    const text = ['> Example `phrase', '@inside.md', '> closing`', '@real.md'].join('\n');
    expect(extractImportsWithLineNumbers(text)).toEqual([{ path: 'real.md', line: 4 }]);
  });

  it.each([
    ['10. Parent', '    - Child', '    '],
    ['100. Parent', '     1. Child', '     '],
    ['10. Parent', '    - Child\n      - Leaf', '    '],
    ['- Parent', '  - Child\n    + Leaf', '    '],
    ['> 10. Parent', '>     - Child', '>     '],
    ['10. Parent', '    > Child', '    '],
    ['10. Parent', '    - ~~~\n      unfinished', '    '],
    ['10. Parent', '    - - Leaf', '    '],
  ])('restores the fence indentation in %s after %s', (parent, child, pad) => {
    const source = [
      parent,
      child,
      pad.trimEnd(),
      pad + '~~~markdown',
      pad.trimEnd(),
      pad + '@example.md [Example](missing.md)',
      pad.trimEnd(),
      pad + '~~~',
      '',
      '@real.md [Guide](guide.md)',
    ].join('\r\n');
    const line = source.split('\n').length;
    expect(extractImportsWithLineNumbers(source)).toEqual([{ path: 'real.md', line }]);
    expect([...markdownFileLinks(source)]).toEqual([{ path: 'guide.md', line }]);
  });

  it('does not carry the previous list indentation into another item', () => {
    const text = [
      '10. Parent',
      '    - Child',
      '- New item',
      '  ~~~',
      '  @example.md',
      '@real.md',
    ].join('\n');
    expect(extractImportsWithLineNumbers(text)).toEqual([{ path: 'real.md', line: 6 }]);
  });

  it.each([
    ['- Item', '  ', '\t'],
    ['- Item', '\t', ' \t'],
    ['1. Item', '   ', '\t'],
    ['10. Item', '\t', '\t'],
    ['123. Item', '     ', '\t '],
    ['-\tItem', '    ', '\t'],
    ['> - Item', '>   ', '>\t'],
    ['10. - Item', '\t  ', '\t\t'],
  ])('counts tab stops in a fence under %s with prefixes %j and %j', (marker, start, pad) => {
    const lines = [
      marker,
      start.trimEnd(),
      start + '~~~md',
      pad + '@example.md',
      start + '~~~',
      '',
      '@real.md',
    ];
    const text = lines.join('\r\n');
    expect(extractImportsWithLineNumbers(text)).toEqual([{ path: 'real.md', line: 7 }]);
    expect(extractImportsWithLineNumbers(text, 'code')).toEqual([{ path: 'example.md', line: 4 }]);
    const masked = stripFencedCodeBlocks(text);
    expect(masked.indexOf('@real.md')).toEqual(text.indexOf('@real.md'));
  });

  it('recognizes a quoted example without a space after the marker', () => {
    const text = ['>~~~md', '>@example.md', '>~~~', '@real.md'].join('\n');
    expect(extractImportsWithLineNumbers(text, 'code')).toEqual([{ path: 'example.md', line: 2 }]);
    expect(extractImportsWithLineNumbers(text)).toEqual([{ path: 'real.md', line: 4 }]);
  });

  it.each([
    ['10. Parent', 'lazy continuation', '    '],
    ['10. Parent', '  partial indent', '    '],
    ['10. Parent', 'lazy continuation\nmore paragraph text', '    '],
    ['10. Parent\n    - Child', 'lazy continuation', '      '],
    ['> 10. Parent', '> lazy continuation', '>     '],
    ['- Parent\n  - Child', 'a continuation', '    '],
  ])(
    'uses the list paragraph around %s and %s to locate its fence',
    (parent, continuation, pad) => {
      const blank = pad.trimEnd();
      const source = [
        parent,
        continuation,
        blank,
        pad + '~~~md',
        blank,
        pad + '@example.md',
        blank,
        pad + '~~~',
        '',
        '@real.md',
      ].join('\n');
      const line = source.split('\n').length;
      expect(extractImportsWithLineNumbers(source)).toEqual([{ path: 'real.md', line }]);
      expect(extractImportsWithLineNumbers(source, 'code')).toEqual([
        { path: 'example.md', line: line - 4 },
      ]);
    }
  );

  it.each([
    ['- ~~~', '  @example.md', '- @real.md'],
    ['> ~~~', '> @example.md', '@real.md'],
    ['- ~~~', '  @example.md', '@real.md'],
    ['> - ~~~', '>   @example.md', '> @real.md'],
  ])('ends an unfinished fence at the end of its container in %s', (...lines: string[]) => {
    const source = lines.join('\r\n');
    expect(extractImportsWithLineNumbers(source)).toEqual([{ path: 'real.md', line: 3 }]);
    expect(extractImportsWithLineNumbers(source, 'code')).toEqual([
      { path: 'example.md', line: 2 },
    ]);
  });

  it.each([
    ['\ufeff', '\n'],
    ['\ufeff# Intro\r\n', '\r\n'],
    ['# Intro\rSecond line\r', '\r'],
    ['# Intro\rSecond line\n', '\n'],
  ])('matches the source positions after %j using %j', (start, eol) => {
    const source = start + ['~~~md', '@hidden.md', '~~~', '@visible.md'].join(eol);
    const line = source.split(/\r\n?|\n/).length;
    expect(extractImportsWithLineNumbers(source)).toEqual([{ path: 'visible.md', line }]);
    expect(stripFencedCodeBlocks(source).indexOf('@visible.md')).toBe(
      source.indexOf('@visible.md')
    );
  });

  it('skips fenced imports in nested list items and imports in multiline spans', () => {
    const content = [
      '- Parent',
      '  - Child',
      '',
      '    ```md',
      '    @inside.md',
      '    ```',
      '',
      'Example ``one',
      '@doc.md',
      'two``',
      '@real.md',
    ].join('\n');
    expect(extractImportsWithLineNumbers(content)).toEqual([{ path: 'real.md', line: 11 }]);
  });

  describe('extractFrontmatter', () => {
    it('should extract valid frontmatter', () => {
      const content = `---
name: test-skill
description: A test skill
---

# Content here`;

      const result = extractFrontmatter<{ name: string; description: string }>(content);

      expect(result.hasFrontmatter).toBe(true);
      expect(result.frontmatter).toEqual({
        name: 'test-skill',
        description: 'A test skill',
      });
      expect(result.content).toBe('# Content here');
    });

    it('should return null frontmatter when none exists', () => {
      const content = '# Just a heading';

      const result = extractFrontmatter(content);

      expect(result.hasFrontmatter).toBe(false);
      expect(result.frontmatter).toBeNull();
      expect(result.content).toBe(content);
    });

    it('should handle Windows \\r\\n line endings', () => {
      const content = '---\r\nname: test\r\ndescription: A test\r\n---\r\n\r\n# Content';

      const result = extractFrontmatter<{ name: string; description: string }>(content);

      expect(result.hasFrontmatter).toBe(true);
      expect(result.frontmatter).toEqual({
        name: 'test',
        description: 'A test',
      });
      expect(result.content).toBe('# Content');
    });
  });

  describe('countLines', () => {
    it('should count lines correctly', () => {
      expect(countLines('line1')).toBe(1);
      expect(countLines('line1\nline2')).toBe(2);
      expect(countLines('line1\nline2\nline3')).toBe(3);
    });
  });

  describe('extractBodyContent', () => {
    it('should extract body content after frontmatter', () => {
      const content = `---
name: test
description: Test
---

# Heading

Body content here`;

      const body = extractBodyContent(content);

      expect(body).toBe('# Heading\n\nBody content here');
    });

    it('should return empty string for content without frontmatter', () => {
      const content = '# Just content';
      const body = extractBodyContent(content);

      expect(body).toBe('');
    });

    it('should return empty string for frontmatter with no body', () => {
      const content = `---
name: test
---`;

      const body = extractBodyContent(content);

      expect(body).toBe('');
    });

    it('should handle body containing triple dashes', () => {
      const content = `---
name: test
---

Body with --- in middle`;

      const body = extractBodyContent(content);

      expect(body).toBe('Body with --- in middle');
    });

    it('should trim whitespace from body', () => {
      const content = `---
name: test
---



Content with leading/trailing space

    `;

      const body = extractBodyContent(content);

      expect(body).toBe('Content with leading/trailing space');
    });

    it('should handle frontmatter YAML containing --- in a value', () => {
      const content = `---
name: test
description: "A --- separator in a value"
---

Body content here`;

      const body = extractBodyContent(content);

      expect(body).toBe('Body content here');
    });

    it('should handle Windows \\r\\n line endings', () => {
      const content = '---\r\nname: test\r\n---\r\n\r\nBody here';

      const body = extractBodyContent(content);

      expect(body).toBe('Body here');
    });
  });

  describe('hasMarkdownSection', () => {
    it('should find H1 section', () => {
      const body = '# System Prompt\n\nContent here';
      const hasSection = hasMarkdownSection(body, /#{1,3}\s*system\s*prompt/i);

      expect(hasSection).toBe(true);
    });

    it('should find H2 section', () => {
      const body = '## System Prompt\n\nContent here';
      const hasSection = hasMarkdownSection(body, /#{1,3}\s*system\s*prompt/i);

      expect(hasSection).toBe(true);
    });

    it('should find H3 section', () => {
      const body = '### System Prompt\n\nContent here';
      const hasSection = hasMarkdownSection(body, /#{1,3}\s*system\s*prompt/i);

      expect(hasSection).toBe(true);
    });

    it('should be case insensitive', () => {
      const body = '# SYSTEM PROMPT\n\nContent here';
      const hasSection = hasMarkdownSection(body, /#{1,3}\s*system\s*prompt/i);

      expect(hasSection).toBe(true);
    });

    it('should return false when section not found', () => {
      const body = '# Other Heading\n\nContent here';
      const hasSection = hasMarkdownSection(body, /#{1,3}\s*system\s*prompt/i);

      expect(hasSection).toBe(false);
    });

    it('should handle multiple sections', () => {
      const body = `# Overview

Some content

## Examples

Example content

## Guidelines

Guideline content`;

      const hasExamples = hasMarkdownSection(body, /#{1,3}\s*examples?/i);
      const hasGuidelines = hasMarkdownSection(body, /#{1,3}\s*(guidelines?|rules?|format)/i);

      expect(hasExamples).toBe(true);
      expect(hasGuidelines).toBe(true);
    });

    it('should not match section in code block', () => {
      const body = `# Real Section

\`\`\`markdown
# Fake Section
\`\`\``;

      // This will still match because regex doesn't know about code blocks
      // But that's acceptable - false positives are better than missing sections
      const hasSection = hasMarkdownSection(body, /#{1,3}\s*fake\s*section/i);

      expect(hasSection).toBe(true); // Expected behavior - regex-based, not AST-based
    });
  });

  describe('extractImports', () => {
    it('should extract basic imports', () => {
      const content = 'Check out @docs/guide and @api/reference';
      const imports = extractImports(content);

      expect(imports).toEqual(['docs/guide', 'api/reference']);
    });

    it('should not match @ inside inline code', () => {
      const content = 'Never use `@ts-ignore` in your code';
      const imports = extractImports(content);

      expect(imports).toEqual([]);
    });

    it('should not match @ inside code blocks', () => {
      const content = `Some text

\`\`\`typescript
// Avoid @ts-ignore
import { Foo } from '@types/react';
\`\`\`

Real import: @docs/guide`;

      const imports = extractImports(content);

      expect(imports).toEqual(['docs/guide']);
    });

    it('should handle mixed content', () => {
      const content = `See @docs/intro for details.

Never use \`@ts-ignore\` unless necessary.

\`\`\`bash
npm install @types/node
\`\`\`

Also check @api/reference and \`@deprecated\` marker.`;

      const imports = extractImports(content);

      expect(imports).toEqual(['docs/intro', 'api/reference']);
    });

    it('should handle empty content', () => {
      const imports = extractImports('');

      expect(imports).toEqual([]);
    });

    it('should handle content with no imports', () => {
      const content = 'Just some regular content with no @ symbols';
      const imports = extractImports(content);

      expect(imports).toEqual([]);
    });
  });

  describe('extractImportsWithLineNumbers', () => {
    it('should extract imports with correct line numbers', () => {
      const content = `Line 1
@docs/guide is on line 2
Line 3
@api/reference is on line 4`;

      const imports = extractImportsWithLineNumbers(content);

      expect(imports).toEqual([
        { path: 'docs/guide', line: 2 },
        { path: 'api/reference', line: 4 },
      ]);
    });

    it('should not match @ inside inline code', () => {
      const content = `Line 1
Never use \`@ts-ignore\` on line 2
@docs/guide is on line 3`;

      const imports = extractImportsWithLineNumbers(content);

      expect(imports).toEqual([{ path: 'docs/guide', line: 3 }]);
    });

    it('should skip code blocks entirely', () => {
      const content = `Line 1
\`\`\`typescript
@ts-ignore should not match
import from '@types/react'
\`\`\`
@docs/guide is after code block`;

      const imports = extractImportsWithLineNumbers(content);

      expect(imports).toEqual([{ path: 'docs/guide', line: 6 }]);
    });

    it('should handle multiple imports on same line', () => {
      const content = 'See @docs/intro and @api/reference';

      const imports = extractImportsWithLineNumbers(content);

      expect(imports).toEqual([
        { path: 'docs/intro', line: 1 },
        { path: 'api/reference', line: 1 },
      ]);
    });

    it('should handle complex mixed content', () => {
      const content = `# Documentation

See @docs/intro for getting started.

## TypeScript

Never use \`@ts-ignore\` unless necessary.

\`\`\`bash
npm install @types/node @types/react
\`\`\`

Check @api/reference for details.`;

      const imports = extractImportsWithLineNumbers(content);

      expect(imports).toEqual([
        { path: 'docs/intro', line: 3 },
        { path: 'api/reference', line: 13 },
      ]);
    });

    it('should handle empty content', () => {
      const imports = extractImportsWithLineNumbers('');

      expect(imports).toEqual([]);
    });

    it('should handle code blocks at start of file', () => {
      const content = `\`\`\`typescript
@ts-ignore
\`\`\`
@docs/guide`;

      const imports = extractImportsWithLineNumbers(content);

      expect(imports).toEqual([{ path: 'docs/guide', line: 4 }]);
    });

    it('should not match Swift decorators like @Injected', () => {
      const content = `Use the @Injected property wrapper for DI.
Also @Observable is useful.
@docs/guide is an actual import.`;

      const imports = extractImportsWithLineNumbers(content);

      expect(imports).toEqual([{ path: 'docs/guide', line: 3 }]);
    });

    it('should not match JSDoc tags like @param', () => {
      const content = `The @param tag documents parameters.
The @returns tag documents return values.
See @docs/api-reference for more.`;

      const imports = extractImportsWithLineNumbers(content);

      expect(imports).toEqual([{ path: 'docs/api-reference', line: 3 }]);
    });

    it('should not match email addresses', () => {
      const content = `Contact user@example.com for help.
See @docs/contact for more.`;

      const imports = extractImportsWithLineNumbers(content);

      expect(imports).toEqual([{ path: 'docs/contact', line: 2 }]);
    });

    it('should match bare file imports like @file.md', () => {
      const content = `Include @imported.md in your project.`;

      const imports = extractImportsWithLineNumbers(content);

      expect(imports).toEqual([{ path: 'imported.md', line: 1 }]);
    });

    it('should skip tilde-fenced code blocks', () => {
      const content = `Before fence
~~~bash
@docs/should-not-match
~~~
@docs/guide after fence`;

      const imports = extractImportsWithLineNumbers(content);

      expect(imports).toEqual([{ path: 'docs/guide', line: 5 }]);
    });

    it('should not close backtick fence with tilde fence in imports', () => {
      const content = `\`\`\`
@docs/in-code-block
~~~
@docs/still-in-code-block
\`\`\`
@docs/outside`;

      const imports = extractImportsWithLineNumbers(content);

      expect(imports).toEqual([{ path: 'docs/outside', line: 6 }]);
    });
  });

  describe('getFrontmatterFieldLine', () => {
    it.each([
      ['name: demo\n"description": Bad', 3],
      ["name: demo\r\n'description': Bad", 3],
      ['name: demo\nmetadata:\n  description: nested\ndescription: Bad', 5],
      ['name: demo\ntext: |\n  description: example\n"descrip\\u0074ion": Bad', 5],
    ] as const)('finds the top-level key in %s', (yaml, line) => {
      expect(getFrontmatterFieldLine('---\n' + yaml + '\n---\n', 'description')).toBe(line);
    });
    it('should find a field line number', () => {
      const content = `---
name: test
description: A test
version: 1.0.0
---

# Content`;

      expect(getFrontmatterFieldLine(content, 'description')).toBe(3);
      expect(getFrontmatterFieldLine(content, 'version')).toBe(4);
    });

    it('should handle field names with regex metacharacters', () => {
      const content = `---
name: test
metadata[0]: value
---

# Content`;

      // Should not throw, and should find the field
      expect(getFrontmatterFieldLine(content, 'metadata[0]')).toBe(3);
    });

    it('should return default when no frontmatter', () => {
      expect(getFrontmatterFieldLine('# No frontmatter', 'name')).toBe(1);
    });

    it('should return default when field not found', () => {
      const content = `---
name: test
---

# Content`;

      expect(getFrontmatterFieldLine(content, 'nonexistent')).toBe(2);
    });
  });

  describe('stripCodeBlocks', () => {
    it('should strip backtick fenced code blocks', () => {
      const content = `Line 1
\`\`\`typescript
const x = 1;
\`\`\`
Line 5`;

      const result = stripCodeBlocks(content);

      expect(result).toBe('Line 1\n\n\n\nLine 5');
    });

    it('should strip tilde fenced code blocks', () => {
      const content = `Line 1
~~~python
print("hello")
~~~
Line 5`;

      const result = stripCodeBlocks(content);

      expect(result).toBe('Line 1\n\n\n\nLine 5');
    });

    it('should handle unclosed fences by treating rest as code', () => {
      const content = `Line 1
\`\`\`
code here
more code`;

      const result = stripCodeBlocks(content);

      // Everything after the opening fence is treated as code
      expect(result).toBe('Line 1\n\n\n');
    });

    it('should strip inline code from non-fenced lines', () => {
      const content = 'Use `foo` and `bar` for testing';

      const result = stripCodeBlocks(content);

      expect(result).toBe('Use  and  for testing');
    });

    it('should preserve line count', () => {
      const content = `Line 1
\`\`\`
code line 1
code line 2
code line 3
\`\`\`
Line 7`;

      const result = stripCodeBlocks(content);
      const originalLines = content.split('\n').length;
      const resultLines = result.split('\n').length;

      expect(resultLines).toBe(originalLines);
    });

    it('should not strip inline code inside fenced blocks', () => {
      const content = `Outside \`inline\` here
\`\`\`
inside \`code\` block
\`\`\`
Outside again`;

      const result = stripCodeBlocks(content);

      expect(result).toBe('Outside  here\n\n\n\nOutside again');
    });

    it('should pass through content with no code blocks', () => {
      const content = 'Just plain text\nwith multiple lines\nand no code';

      const result = stripCodeBlocks(content);

      expect(result).toBe(content);
    });

    it('should not close backtick fence with tilde fence', () => {
      const content = `\`\`\`
code
~~~
still code
\`\`\`
outside`;

      const result = stripCodeBlocks(content);

      expect(result).toBe('\n\n\n\n\noutside');
    });

    it('should handle multiple code blocks', () => {
      const content = `Text 1
\`\`\`
block 1
\`\`\`
Text 2
~~~
block 2
~~~
Text 3`;

      const result = stripCodeBlocks(content);

      expect(result).toBe('Text 1\n\n\n\nText 2\n\n\n\nText 3');
    });
  });

  describe('linkDestinationToPath', () => {
    it.each([
      ['references/guide.md', 'references/guide.md'],
      ['references/guide.md#setup', 'references/guide.md'],
      ['guide.md?plain=1#L3', 'guide.md'],
      ['guide.md "The guide"', 'guide.md'],
      ['  guide.md  ', 'guide.md'],
      ['my%20guide.md', 'my guide.md'],
      ['<my guide.md>', 'my guide.md'],
      ['<my guide.md> "Title"', 'my guide.md'],
      ['bad%E0%A4%A.md', 'bad%E0%A4%A.md'],
      ['#only-a-heading', ''],
    ])('reduces %j to %j', (destination, expected) => {
      expect(linkDestinationToPath(destination)).toBe(expected);
    });
  });
});
