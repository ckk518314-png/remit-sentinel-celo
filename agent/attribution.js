// Attribution-code helpers (pure, no side effects — safe to import
// from tests). Loops issues a per-project code at enrollment; that
// site-issued code is authoritative and wins over the repo-derived
// guess. codeFromRepo("owner/repo") = "celo_" + first 12 hex of the
// SHA-256 of the lowercased slug is kept as a pre-registration
// fallback only. A stale or copied code tags transactions that credit
// nobody, so the CLI fails fast on mismatch against whichever source
// of truth is set.

import { createHash } from 'node:crypto';

export function codeFromRepo(slug) {
  const clean = slug.trim().toLowerCase().replace(/^https:\/\/github\.com\//, '');
  return `celo_${createHash('sha256').update(clean).digest('hex').slice(0, 12)}`;
}

export function checkAttributionCode(code, slug, siteCode) {
  const expected = siteCode || (slug ? codeFromRepo(slug) : null);
  if (code && expected && code !== expected) {
    throw new Error(
      `LOOPS_CODE ${code} does not match expected ${expected}${siteCode ? ' (site-issued at enrollment)' : ` (codeFromRepo(${slug}))`} — fix before sending any tx`,
    );
  }
  return code || null;
}
