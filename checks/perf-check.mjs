import {strict as assert} from 'node:assert';

// Static motion-budget contract for the one-time hero entrance and the shared button micro-interactions.
// The reduced-motion override is structural: every added animation/transition lives inside
// @media(prefers-reduced-motion:no-preference), so under reduce none of this motion applies at all.
// shortcut: static source contract only; a live headless-Chrome pacing probe stays a parent-side browser follow-up, not faked here.
const html = await Bun.file(new URL('../index.html', import.meta.url)).text();
const css = await Bun.file(new URL('../src/app.css', import.meta.url)).text();

// Brace walker: rules become {sel, decls, media}; @keyframes become {sel, frames:[{sel,decls}], media}.
function rules(css) {
  let i = 0;
  const walk = media => {
    const items = [];
    let buf = '';
    while (i < css.length) {
      const c = css[i++];
      if (c === '{') {
        const sel = buf.trim();
        buf = '';
        if (sel.startsWith('@media')) items.push(...walk(sel));
        else if (sel.startsWith('@keyframes')) items.push({sel, frames: walk(media), media});
        else {
          let decls = '', depth = 1;
          while (i < css.length && depth > 0) {
            const d = css[i++];
            if (d === '{') { depth++; decls += d; }
            else if (d === '}') { if (--depth === 0) break; decls += d; }
            else decls += d;
          }
          items.push({sel, decls: decls.trim(), media});
        }
      } else if (c === '}') break;
      else buf += c;
    }
    return items;
  };
  return walk(null);
}

const all = [];
all.push(...rules(css.replace(/\/\*[\s\S]*?\*\//g, '')));
const gated = rule => (rule.media ?? '').includes('prefers-reduced-motion:no-preference');

// (1) Entrance: three staggered steps, bounded total, fill mode so the text is visible afterwards.
const entrance = all.filter(rule => /animation:hero-rise/.test(rule.decls ?? ''));
assert.equal(entrance.length, 3, 'entrance must cover both title lines and the lead paragraph');
let total = 0;
for (const rule of entrance) {
  const match = (rule.decls ?? '').match(/animation:hero-rise (\d+)ms cubic-bezier\([^)]*\)(?: (\d+)ms)? both/);
  assert(match, `entrance needs a duration, an optional delay, and fill-mode both: ${rule.sel}`);
  assert(gated(rule), `entrance must be reduced-motion gated: ${rule.sel}`);
  total = Math.max(total, Number(match[1]) + Number(match[2] ?? 0));
}
assert.ok(total >= 900 && total <= 1200, `entrance total ${total}ms must stay inside the ~1.1s budget`);
const rise = all.find(rule => rule.sel === '@keyframes hero-rise');
assert(rise, 'hero-rise keyframes must exist');
const frame = sel => rise.frames.find(item => item.sel === sel);
assert(frame('from') && /opacity:0/.test(frame('from').decls), 'entrance starts from a hidden state');
assert(frame('to') && /opacity:1/.test(frame('to').decls) && /translateY\(0\)/.test(frame('to').decls), 'entrance must end fully visible');
assert.equal((html.match(/dataset\.enter=''/g) ?? []).length, 1, 'data-enter is set exactly once, on load');
const removal = html.match(/setTimeout\(\(\)=>hero\.removeAttribute\('data-enter'\),(\d+)\)/);
assert(removal, 'the entrance attribute must be removed on a timer');
assert(Number(removal[1]) >= total, 'the removal timer must outlive the entrance budget');

// (2) Reduced-motion override for every added transition and hover/press transform.
const microTransition = all.filter(rule => /transition:transform/.test(rule.decls ?? ''));
assert(microTransition.length >= 1, 'the shared micro-interaction transition must exist');
for (const rule of microTransition) assert(gated(rule), `micro transition must be reduced-motion gated: ${rule.sel}`);
const motion = all.filter(rule => /:hover|:active/.test(rule.sel ?? '') && /transform:translateY/.test(rule.decls ?? ''));
assert(motion.length >= 2, 'hover lift and active press-down transforms must exist');
for (const rule of motion) assert(gated(rule), `hover/press motion must be reduced-motion gated: ${rule.sel}`);

// (3) Hover/press transform magnitude stays within the 2px micro-interaction bound.
for (const rule of motion) {
  for (const lift of (rule.decls ?? '').matchAll(/translateY\((-?\d+(?:\.\d+)?)px\)/g)) {
    assert.ok(Math.abs(Number(lift[1])) <= 2, `hover/press lift must stay within 2px: ${rule.sel}`);
  }
}

// (4) No transition or animation may target the canvas or audio-critical paths.
const critical = part => /(^|[^A-Za-z0-9_-])(canvas|#art|#audio|audio)([^A-Za-z0-9_-]|$)/.test(part);
for (const rule of all) {
  if (!rule.decls || (rule.sel ?? '').startsWith('@')) continue;
  if (!(rule.sel ?? '').split(',').some(critical)) continue;
  const decls = rule.decls.replace(/(transition|animation):none[^;]*;?/g, '');
  assert(!/(transition|animation)[^-a-z]/.test(decls), `no motion may be added to canvas or audio paths: ${rule.sel}`);
}

console.log(`PASS: perf motion budget — entrance ${entrance.length} steps/${total}ms fill-mode both, ${motion.length} hover/press rules ≤2px, every added animation/transition reduced-motion gated, canvas and audio paths motion-free`);
