import {
  isCodexPluginManifestPath,
  isPortablePluginManifest,
} from '../../src/utils/formats/plugin-manifest';

describe('plugin manifest helpers', () => {
  describe('isPortablePluginManifest', () => {
    it.each([
      ['{"$schema":"https://agent-plugins.org/schemas/1.0.0/plugin.schema.json"}', true],
      ['{"$schema":"https://agent-plugins.org/schemas/1.1.0/plugin.schema.json","name":"x"}', true],
      ['{"$schema":"https://example.com/plugin.schema.json"}', false],
      ['{"name":"x"}', false],
      ['{"$schema": 5}', false],
      ['[]', false],
      ['not json', false],
    ])('%s -> %s', (content, expected) => {
      expect(isPortablePluginManifest(content)).toBe(expected);
    });
  });

  describe('isCodexPluginManifestPath', () => {
    it.each([
      ['/repo/.codex-plugin/plugin.json', true],
      ['.codex-plugin/plugin.json', true],
      ['C:\\repo\\.codex-plugin\\plugin.json', true],
      ['/repo/.claude-plugin/plugin.json', false],
      ['/repo/plugin.json', false],
      ['/repo/not.codex-plugin/plugin.json', false],
    ])('%s -> %s', (path, expected) => {
      expect(isCodexPluginManifestPath(path)).toBe(expected);
    });
  });
});
