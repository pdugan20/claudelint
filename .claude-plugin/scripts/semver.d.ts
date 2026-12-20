/** SemVer grammar shared with the standalone plugin. */
export const SEMVER_RE: RegExp;
/** Compare precedence, returning NaN if either version is malformed. */
export function compareSemver(a: string, b: string): number;
