#!/usr/bin/env bun
// SONORA gate: run every checks/*-check.mjs, then bun build.mjs, then git diff --check.
// Prints PASS/FAIL per stage and re-runs only failed stages, up to --rounds N (default 3). It never deploys or pushes.
import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const flag = process.argv.indexOf('--rounds');
const requested = flag >= 0 ? Number(process.argv[flag + 1]) : 3;
if (flag >= 0 && (!Number.isInteger(requested) || requested < 1)) {
  console.error('usage: bun scripts/gate.mjs [--rounds N]');
  process.exit(2);
}
const checks = readdirSync(join(root, 'checks')).filter(name => name.endsWith('-check.mjs')).sort();
if (!checks.length) throw Error('no checks/*-check.mjs found');
const stages = [
  ...checks.map(name => ({label: `checks/${name}`, cmd: 'bun', args: ['checks/' + name]})),
  {label: 'build.mjs', cmd: 'bun', args: ['build.mjs']},
  {label: 'git diff --check', cmd: 'git', args: ['diff', '--check']},
];
let pending = stages;
let round = 0;
while (pending.length > 0 && round < requested) {
  round += 1;
  console.log(`\n=== SONORA gate round ${round}/${requested}: ${pending.length} stage${pending.length === 1 ? '' : 's'} ===`);
  const failed = [];
  for (const stage of pending) {
    console.log(`\n--- ${stage.label} ---`);
    const result = spawnSync(stage.cmd, stage.args, {cwd: root, stdio: 'inherit'});
    const ok = !result.error && result.status === 0;
    console.log(`${ok ? '[PASS]' : '[FAIL]'} ${stage.label}`);
    if (!ok) failed.push(stage);
  }
  pending = failed;
}
const passed = pending.length === 0;
console.log(`\n=== GATE ${passed ? 'PASS' : 'FAIL'} after ${round} round${round === 1 ? '' : 's'} ===`);
process.exit(passed ? 0 : 1);
