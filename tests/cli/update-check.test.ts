/**
 * Tests for update check utility
 *
 * Overrides HOME to a temp directory so tests use an empty cache
 * instead of the real ~/.claudelint/update-check.json.
 */

import { mkdirSync, writeFileSync, mkdtempSync, rmSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { checkForUpdate } from '../../src/cli/utils/update-check';

describe('update-check', () => {
  const originalEnv = process.env;
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = mkdtempSync(join(tmpdir(), 'claudelint-test-'));
    process.env = { ...originalEnv, HOME: tmpDir };
  });

  afterEach(() => {
    process.env = originalEnv;
    rmSync(tmpDir, { recursive: true, force: true });
  });

  function cachedCheck(current: string, latest: string) {
    delete process.env.CI;
    delete process.env.NO_UPDATE_NOTIFIER;
    const dir = join(tmpDir, '.claudelint');
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, 'update-check.json'),
      JSON.stringify({ lastCheck: Date.now(), latestVersion: latest })
    );
    return checkForUpdate(current);
  }

  it.each([
    ['1.0.0-rc.3', '1.0.0'],
    ['1.0.0-beta.2', '1.0.0-beta.10'],
    ['1.0.0-next-release.1', '1.0.0-next-release.2'],
    ['1.0.0-5', '1.0.0-0a'],
    ['1.0.0-2', '1.0.0-1e1'],
    ['1.0.0-9007199254740992', '1.0.0-9007199254740993'],
    ['1.0.0-rc.1+aaa', '1.0.0-rc.2+bbb'],
    ['1.0.0', '1.0.1-rc.1'],
    ['v1.8.9', 'v1.9.0'],
  ])('suggests an update from %s to %s only in ascending order', (earlier, later) => {
    expect(cachedCheck(earlier, later)).toContain(earlier + ' -> ' + later);
    expect(cachedCheck(later, earlier)).toBeNull();
  });

  it.each(['1.2.3+build.2', '1.2.3', '2.0.0-01', '2026.x', '9.3.0 bogus'])(
    'ignores equal or malformed cache value %s',
    (latest) => {
      expect(cachedCheck('1.2.3+build.1', latest)).toBeNull();
    }
  );

  it('returns null when NO_UPDATE_NOTIFIER is set', () => {
    process.env.NO_UPDATE_NOTIFIER = '1';
    const result = checkForUpdate('1.0.0');
    expect(result).toBeNull();
  });

  it('returns null when CI is set', () => {
    process.env.CI = 'true';
    const result = checkForUpdate('1.0.0');
    expect(result).toBeNull();
  });

  it('returns null on first run (no cache)', () => {
    delete process.env.NO_UPDATE_NOTIFIER;
    delete process.env.CI;
    const result = checkForUpdate('0.2.0-beta.1');
    expect(result).toBeNull();
  });

  it('does not throw errors', () => {
    delete process.env.NO_UPDATE_NOTIFIER;
    delete process.env.CI;
    expect(() => checkForUpdate('1.0.0')).not.toThrow();
  });
});
