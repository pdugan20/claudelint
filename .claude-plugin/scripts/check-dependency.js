#!/usr/bin/env node
'use strict';

const { execSync } = require('child_process');
const { readFileSync } = require('fs');
const { createRequire } = require('module');
const { join } = require('path');
const { compareSemver, SEMVER_RE } = require('./semver');

const PLUGIN_VERSION = '1.0.1'; // Updated by sync-versions

/**
 * Determine what action(s) to recommend based on version comparison.
 *
 * @param {object} params
 * @param {string|null} params.latestNpm - Latest published npm version, or null if unavailable
 * @param {string|null} params.installedCli - Installed CLI version, or null if not installed
 * @param {boolean} params.isGlobal - Whether the CLI install is global
 * @param {string} params.pluginVersion - Hardcoded plugin version
 * @returns {{ messages: string[] }}
 */
function checkVersions({ latestNpm, installedCli, isGlobal, pluginVersion }) {
  const messages = [];

  // CLI not installed
  if (!installedCli) {
    messages.push(
      'IMPORTANT: The claudelint CLI is not installed. Plugin skills will not work without it. ' +
        'Before doing anything else, tell the user and ask if they would like you to run: ' +
        'npm install -g claude-code-lint (for all projects) ' +
        'or npm install --save-dev claude-code-lint (for this project only)'
    );
    return { messages };
  }

  const installCmd = isGlobal
    ? 'npm install -g claude-code-lint'
    : 'npm install --save-dev claude-code-lint';

  // npm registry version available (online mode)
  if (latestNpm) {
    if (compareSemver(latestNpm, installedCli) > 0) {
      messages.push(
        `IMPORTANT: The claudelint CLI is outdated (${installedCli} installed, ${latestNpm} available). ` +
          `Before doing anything else, tell the user and ask if they would like you to run: ` +
          `${installCmd}@${latestNpm}`
      );
    }
    // npm reports CLI releases, not the versions offered by the user's marketplace.
    // A marketplace can pin an older plugin even when both artifacts share release
    // versions in this repository. Leave plugin update detection to Claude Code.
    return { messages };
  }

  // npm unavailable (fallback) — only suggest upgrade, never downgrade
  if (compareSemver(pluginVersion, installedCli) > 0) {
    messages.push(
      `IMPORTANT: The claudelint CLI is outdated (${installedCli} installed, plugin expects ${pluginVersion}). ` +
        `Before doing anything else, tell the user and ask if they would like you to run: ` +
        `${installCmd}@${pluginVersion}`
    );
  }

  return { messages };
}

/**
 * Get the latest published npm version with a timeout.
 * Returns null on failure/timeout.
 */
function fetchLatestNpmVersion(timeoutMs) {
  if (timeoutMs === undefined) timeoutMs = 3000;
  try {
    const output = execSync('npm view claude-code-lint version', {
      encoding: 'utf-8',
      timeout: timeoutMs,
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
    if (SEMVER_RE.test(output)) {
      return output;
    }
    return null;
  } catch (_e) {
    return null;
  }
}

/**
 * Get the installed CLI version.
 * Returns { version, isGlobal } or null if not installed.
 */
function getInstalledCliVersion() {
  // Match the skills' npm exec lookup, including packages hoisted to a workspace
  // root. Resolve from the project, never from the cached plugin directory.
  try {
    const project = createRequire(join(process.cwd(), 'package.json'));
    const manifest = project.resolve('claude-code-lint/package.json');
    const { version } = JSON.parse(readFileSync(manifest, 'utf8'));
    if (typeof version === 'string' && SEMVER_RE.test(version)) {
      return { version, isGlobal: false };
    }
  } catch (_e) {
    // No local package. A global installation may still be available.
  }

  try {
    const output = execSync('claudelint --version', {
      encoding: 'utf-8',
      timeout: 5000,
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
    const version = output.replace(/^claudelint v/, '');
    if (SEMVER_RE.test(version)) {
      return { version, isGlobal: true };
    }
  } catch (_e) {
    // Not installed globally
  }

  return null;
}

/**
 * Output JSON with additionalContext for Claude.
 */
function outputResult(context) {
  if (!context) return;
  const json = JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'SessionStart',
      additionalContext: context,
    },
  });
  process.stdout.write(json + '\n');
}

/**
 * Main entry point. Always exits 0.
 */
function main() {
  try {
    const latestNpm = fetchLatestNpmVersion();
    const cliInfo = getInstalledCliVersion();

    const result = checkVersions({
      latestNpm,
      installedCli: cliInfo ? cliInfo.version : null,
      isGlobal: cliInfo ? cliInfo.isGlobal : true,
      pluginVersion: PLUGIN_VERSION,
    });

    if (result.messages.length > 0) {
      outputResult(result.messages.join(' '));
    }
  } catch (_e) {
    // Never fail — hook errors block the session
  }
  process.exit(0);
}

// Export for testing
module.exports = {
  PLUGIN_VERSION,
  compareSemver,
  checkVersions,
  fetchLatestNpmVersion,
  getInstalledCliVersion,
};

// Run if executed directly
if (require.main === module) {
  main();
}
