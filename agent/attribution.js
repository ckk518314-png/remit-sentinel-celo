// Attribution-code helpers (pure, no side effects — safe to import
// from tests). The Loops-assigned code must be the repo-derived one:
// codeFromRepo("owner/repo") = "celo_" + first 12 hex of the
// SHA-256 of the lowercased slug. A stale or copied code tags
// transactions that credit nobody, so the CLI fails fast on mismatch.

import { createHash } from 'node:crypto';

export function codeFromRepo(slug) {
  const clean = slug.trim().toLowerCase().replace(/^https:\/\/github\.com\//, '');
  return `celo_${createHash('sha256').update(clean).digest('hex').slice(0, 12)}`;
}

export function checkAttributionCode(code, slug) {
  if (code && slug && codeFromRepo(slug) !== code) {
    throw new Error(
      `LOOPS_CODE ${code} does not match codeFromRepo(${slug}) = ${codeFromRepo(slug)} — fix before sending any tx`,
    );
  }
  return code || null;
}
