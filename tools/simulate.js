// Simule plusieurs façons de jouer pour vérifier que « attendre et faire des chaînes » bat « tout taper vite ».
// Usage : node tools/simulate.js [nombre de parties]
import { CONFIG } from '../src/core/config.js';
import { MODES, modeConfig } from '../src/core/modes.js';
import { createGame, makeRng, step, tap, previewTap, ripeness, timeToTouch } from '../src/core/rules.js';

const DT = 1 / 60;
const TAP_COOLDOWN = 0.22; // un humain tape au plus ~4-5 fois par seconde
const REACTION = 0.3;      // marge de sécurité d'un joueur prudent (s)

const STRATEGIES = {
  'tout taper tout de suite': (g) => g.bubbles[0],
  'taper à mi-taille, une par une': (g) => g.bubbles.find((b) => ripeness(g, b) >= 0.5),
  'attendre et faire des chaînes': (g) => {
    const urgent = g.bubbles.filter((b) => timeToTouch(g, b) < REACTION);
    if (!urgent.length) return null;
    return urgent.reduce((a, b) => (previewTap(g, b) > previewTap(g, a) ? b : a));
  },
  'attendre trop (réagit tard)': (g) => {
    const urgent = g.bubbles.filter((b) => timeToTouch(g, b) < 0.06);
    if (!urgent.length) return null;
    return urgent.reduce((a, b) => (previewTap(g, b) > previewTap(g, a) ? b : a));
  },
  'ne jamais taper': () => null,
};

function play(pick, seed, cfg) {
  const g = createGame(makeRng(seed), cfg);
  let cd = 0, taps = 0;
  while (!g.over && g.t < 600) { // 10 min max (Sursis peut durer)
    step(g, DT);
    cd -= DT;
    if (cd <= 0 && !g.over) {
      const b = pick(g);
      if (b) { tap(g, b.x, b.y); taps++; cd = TAP_COOLDOWN; }
    }
  }
  return { score: g.score, chain: g.bestChain, lost: g.lost, taps, duree: g.t };
}

export function evaluate(cfg = CONFIG, runs = 200) {
  const res = {};
  for (const [name, pick] of Object.entries(STRATEGIES)) {
    const all = Array.from({ length: runs }, (_, i) => play(pick, 1000 + i, cfg));
    const avg = (k) => all.reduce((s, r) => s + r[k], 0) / runs;
    res[name] = { score: Math.round(avg('score')), chaineMax: +avg('chain').toFixed(1), perdues: Math.round(avg('lost')), taps: Math.round(avg('taps')), duree: Math.round(avg('duree')) };
  }
  return res;
}

if (process.argv[1]?.endsWith('simulate.js')) {
  const runs = +process.argv[2] || 200;
  for (const mode of MODES) {
    const r = evaluate(modeConfig(mode), runs);
    console.log(`
=== Mode ${mode.name} (${runs} parties par stratégie) ===`);
    console.table(r);
    const ratio = r['attendre et faire des chaînes'].score / Math.max(1, r['tout taper tout de suite'].score);
    console.log(`Chaînes / tout taper = x${ratio.toFixed(1)}`);
  }
}
