#!/usr/bin/env node
'use strict';

// The standalone ZIP has no npm dependencies. Use the same package lookup for
// SessionStart and the skills, without running project code during startup.
const { execSync, spawnSync } = require('node:child_process');
const { existsSync, readFileSync, realpathSync, statSync } = require('node:fs');
const { dirname, isAbsolute, join } = require('node:path');
const { SEMVER_RE } = require('./semver');

function readPackage(directory, isGlobal) {
  // Follow a linked package (including pnpm's store) before checking its files.
  const root = realpathSync(directory);
  const manifest = join(root, 'package.json');
  if (realpathSync(manifest) !== manifest) return null;
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'));
  if (
    pkg.name !== 'claude-code-lint' ||
    typeof pkg.version !== 'string' ||
    !SEMVER_RE.test(pkg.version) ||
    !['bin/claudelint', './bin/claudelint'].includes(pkg.bin?.claudelint)
  )
    return null;

  const bin = join(root, pkg.bin.claudelint);
  if (realpathSync(bin) !== bin || !statSync(bin).isFile()) return null;
  return { version: pkg.version, isGlobal, bin };
}

function getInstalledCli() {
  try {
    // Include dependencies hoisted to a workspace root. A broken local install
    // must be repaired before a different version can run in its place.
    for (let dir = process.cwd(); ; dir = dirname(dir)) {
      const local = join(dir, 'node_modules', 'claude-code-lint');
      if (existsSync(local)) return readPackage(local, false);
      if (dirname(dir) === dir) break;
    }

    const modules = execSync('npm root --global', {
      cwd: __dirname,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 3000,
    }).trim();
    if (!isAbsolute(modules)) return null;
    return readPackage(join(modules, 'claude-code-lint'), true);
  } catch {
    return null;
  }
}

function main() {
  const cli = getInstalledCli();
  if (!cli) {
    process.stderr.write(
      'No valid claude-code-lint installation found. Install or repair it with npm install --save-dev claude-code-lint\n'
    );
    process.exitCode = 1;
    return;
  }
  const child = spawnSync(process.execPath, [cli.bin, ...process.argv.slice(2)], {
    stdio: 'inherit',
  });
  if (child.error) throw child.error;
  if (child.signal) process.kill(process.pid, child.signal);
  process.exitCode = child.status ?? 1;
}

module.exports = { getInstalledCli };
if (require.main === module) main();
