// Build step for the RemitSentinel agent: syntax-check every source and
// test file, and verify the submission artifacts (demo page, README,
// payroll list) are present. No bundling — the agent ships as plain
// Node ESM, so "build" means "everything parses and everything the
// submission needs is here".
//
// node --check on .js files: modern Node (>= 22) honours the
// package.json "type": "module" next to the file. If an older Node
// rejects ESM syntax, retry that file with
// --experimental-default-type=module before giving up.

import { readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const agentDir = dirname(fileURLToPath(import.meta.url));
const repoDir = join(agentDir, '..');

function* jsFiles(dir) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules') continue;
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) yield* jsFiles(p);
    else if (/\.(js|mjs)$/.test(entry)) yield p;
  }
}

function checkSyntax(file) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    if (/import|export|Unexpected token/.test(String(err.stderr ?? err.message))) {
      execFileSync(process.execPath, ['--experimental-default-type=module', '--check', file], { stdio: 'pipe' });
      return;
    }
    throw err;
  }
}

let checked = 0;
for (const file of jsFiles(agentDir)) {
  checkSyntax(file);
  checked++;
}

const required = ['docs/index.html', 'README.md', 'agent/package.json', 'payroll.json'];
for (const rel of required) {
  if (!existsSync(join(repoDir, rel))) throw new Error(`missing required file: ${rel}`);
}

console.log(`build ok: ${checked} JS files syntax-checked, ${required.length} required files present`);
