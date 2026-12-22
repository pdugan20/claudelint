import { fileURLToPath } from 'node:url';
import { configDefaults, defineConfig } from 'vitest/config';

const mock = (name: string) =>
  fileURLToPath(new URL(`./tests/__mocks__/${name}.ts`, import.meta.url));

export default defineConfig({
  // Every test uses these plain versions, so output has no color or spinner.
  resolve: { alias: { chalk: mock('chalk'), ora: mock('ora') } },
  test: {
    globals: true,
    include: ['{src,tests}/**/*.test.ts'],
    exclude: [...configDefaults.exclude, 'tests/fixtures/**'],
    // Bound CLI subprocess concurrency for integration tests and local validation.
    maxWorkers: 2,
    coverage: {
      provider: 'istanbul',
      include: ['src/**/*.ts'],
      exclude: [
        '**/*.d.ts',
        '**/*.test.ts',
        // Entry points and barrel re-exports
        'src/index.ts',
        'src/api/index.ts',
        'src/schemas/index.ts',
        'src/utils/index.ts',
        'src/utils/validators/index.ts',
        'src/validators/index.ts',
        // Generated files
        'src/rules/rule-ids.ts',
        'src/rules/index.ts',
        // CLI (tested via integration tests, not unit tests)
        'src/cli.ts',
        'src/cli/commands/**',
        'src/cli/init-wizard.ts',
        'src/cli/config-debug.ts',
        'src/cli/utils/logger.ts',
        'src/cli/utils/config-loader.ts',
        'src/cli/utils/system-tools.ts',
        'src/cli/utils/formatters/**',
      ],
      reporter: ['text', 'json', 'lcov', 'clover'],
      thresholds: { branches: 70, functions: 80, lines: 80, statements: 80 },
    },
  },
});
