'use strict';

// This module ships with both the standalone plugin and the npm package.
// Keep it dependency-free so the session hook works before the CLI is installed.
const SEMVER_RE =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

function compareIdentifier(a, b) {
  if (a === b) return 0;
  const numericA = /^\d+$/.test(a);
  const numericB = /^\d+$/.test(b);
  if (numericA !== numericB) return numericA ? -1 : 1;
  // Numeric identifiers have no leading zeros. Comparing lengths first
  // preserves precision for identifiers above Number.MAX_SAFE_INTEGER.
  if (numericA && a.length !== b.length) return a.length < b.length ? -1 : 1;
  return a < b ? -1 : 1;
}

function parseVersion(value) {
  if (typeof value !== 'string') return null;
  return value.replace(/^v/, '').match(SEMVER_RE);
}

/** Return -1, 0 or 1 in SemVer order. Invalid versions never prompt an update. */
function compareSemver(a, b) {
  const left = parseVersion(a);
  const right = parseVersion(b);
  if (!left || !right) return NaN;
  // The first three groups are major, minor and patch. Build metadata
  // (the fifth group) does not affect precedence.
  for (let i = 1; i <= 3; i++) {
    const order = compareIdentifier(left[i], right[i]);
    if (order) return order;
  }
  const preA = left[4]?.split('.');
  const preB = right[4]?.split('.');
  if (!preA) return preB ? 1 : 0;
  if (!preB) return -1;
  for (let i = 0; i < Math.min(preA.length, preB.length); i++) {
    const order = compareIdentifier(preA[i], preB[i]);
    if (order) return order;
  }
  return Math.sign(preA.length - preB.length);
}

module.exports = { SEMVER_RE, compareSemver };
