// Règles de CUVE, sans Phaser : utilisables dans le jeu ET dans la simulation node.
import { CONFIG } from './config.js';

export function makeRng(seed = Date.now()) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(rng = Math.random, cfg = CONFIG) {
  return {
    cfg, rng, t: 0, nextSpawn: 0.3, nextId: 1, bubbles: [], score: 0, bestChain: 0, lost: 0, over: false,
    timeLeft: cfg.TIME_START ?? cfg.DURATION, // secondes restantes (le mode Sursis en rajoute)
    tapsLeft: cfg.TAPS ?? Infinity,           // coups restants (mode Dix coups)
  };
}

/** Taille de 0 (naissance) à 1 (éclatement seul). */
export const ripeness = (g, b) => Math.min(1, (b.r - g.cfg.R0) / (g.cfg.R_MAX - g.cfg.R0));

/** Valeur d'une bulle récoltée seule : presque rien tant qu'elle est petite. */
export const bubbleValue = (g, b) => b.bonus ? g.cfg.BONUS_VALUE : 1 + Math.floor(g.cfg.VALUE_K * ripeness(g, b) ** 2);

export const chainPoints = (g, values) =>
  values.length ? Math.round(values.reduce((s, v) => s + v, 0) * g.cfg.CHAIN_MULT ** (values.length - 1)) : 0;

/** Points d'une chaîne : somme × 1,6^(n−1), doublée si la bulle ×2 en fait partie. */
export const chainScore = (g, chain) =>
  chainPoints(g, chain.map((c) => bubbleValue(g, c.b))) * (chain.some((c) => c.b.bonus) ? g.cfg.BONUS_MULT : 1);

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;

/** Secondes avant que la bulle éclate seule (contact ou taille max), si personne ne tape. */
export function timeToTouch(g, b) {
  let t = (g.cfg.R_MAX - b.r) / b.grow;
  if (b.bonus || b.hard) return Infinity;
  for (const o of g.bubbles) if (o !== b && !o.bonus) t = Math.min(t, gap(b, o) / (b.grow + o.grow));
  return t;
}

/** Bulles emportées si `start` éclate : liste ordonnée avec la profondeur (pour les sons en gamme). */
export function chainFrom(g, start) {
  const seen = new Set([start.id]);
  const out = [{ b: start, depth: 0 }];
  for (let i = 0; i < out.length; i++) {
    const { b, depth } = out[i];
    const reach = g.cfg.REACH_K * b.r;
    for (const o of g.bubbles) {
      // le savon dur bloque la chaîne
      if (!o.hard && !seen.has(o.id) && gap(b, o) <= reach) { seen.add(o.id); out.push({ b: o, depth: depth + 1 }); }
    }
  }
  return out;
}

/** Points que rapporterait un tap sur `b` (sans rien changer). */
export const previewTap = (g, b) => b.hard ? 0 : chainScore(g, chainFrom(g, b));

export function bubbleAt(g, x, y) {
  let best = null, bestD = Infinity;
  for (const b of g.bubbles) {
    const d = Math.hypot(b.x - x, b.y - y) - b.r;
    if (d <= g.cfg.TAP_PAD && d < bestD) { best = b; bestD = d; }
  }
  return best;
}

function burst(g, start, scored) {
  const chain = chainFrom(g, start);
  const ids = new Set(chain.map((c) => c.b.id));
  g.bubbles = g.bubbles.filter((b) => !ids.has(b.id));
  const points = scored ? chainScore(g, chain) : 0;
  if (scored) { g.score += points; g.bestChain = Math.max(g.bestChain, chain.length); }
  else g.lost += chain.length;
  return { type: scored ? 'harvest' : 'accident', chain, points };
}

/** Le joueur tape en (x, y). Renvoie l'événement, ou null si rien n'est touché. */
export function tap(g, x, y) {
  if (g.over) return null;
  const b = bubbleAt(g, x, y);
  if (!b) return null;
  const ev = b.hard ? clearHard(g, b) : burst(g, b, true);
  if (ev.type === 'harvest' && ev.chain.length >= (g.cfg.BONUS_AFTER || Infinity)) ev.bonus = spawnBonus(g, ev.chain);
  if (g.cfg.TIME_GAIN) { // Sursis : la récolte rachète du temps
    ev.gain = Math.min(g.cfg.GAIN_MAX, ev.points * g.cfg.TIME_GAIN);
    g.timeLeft += ev.gain;
  }
  if (--g.tapsLeft <= 0) g.over = true; // Dix coups : fin après le dernier tap
  return ev;
}

/** Tap sur un savon dur : il disparaît, mais coûte des points (jamais sous 0). */
function clearHard(g, b) {
  g.bubbles = g.bubbles.filter((o) => o !== b);
  const cost = Math.min(g.score, g.cfg.HARD_PENALTY || 0);
  g.score -= cost;
  return { type: 'clear', chain: [{ b, depth: 0 }], points: -cost };
}

/** Récompense d'une grosse chaîne : une bulle ×2 là où la chaîne a éclaté (une seule à la fois). */
function spawnBonus(g, chain) {
  if (g.bubbles.some((o) => o.bonus)) return null;
  for (const { b: spot } of chain) {
    const b = { id: g.nextId, x: spot.x, y: spot.y, r: g.cfg.BONUS_R, grow: 0, bonus: true, born: g.t };
    b.x = Math.min(Math.max(b.x, b.r), g.cfg.JAR_W - b.r);
    b.y = Math.min(Math.max(b.y, b.r), g.cfg.JAR_H - b.r);
    if (g.bubbles.every((o) => gap(b, o) > 2)) { g.nextId++; g.bubbles.push(b); return b; }
  }
  return null;
}

function trySpawn(g) {
  const { cfg, rng } = g;
  for (let k = 0; k < 24; k++) {
    const b = { id: g.nextId, r: cfg.R0, x: cfg.R0 + rng() * (cfg.JAR_W - 2 * cfg.R0), y: cfg.R0 + rng() * (cfg.JAR_H - 2 * cfg.R0) };
    if (g.bubbles.every((o) => gap(b, o) >= cfg.SPAWN_GAP)) {
      b.grow = cfg.GROW_MIN + rng() * (cfg.GROW_MAX - cfg.GROW_MIN);
      const hards = g.bubbles.filter((o) => o.hard).length;
      if (cfg.HARD_CHANCE && hards < cfg.HARD_MAX && rng() < cfg.HARD_CHANCE) {
        const r = cfg.HARD_R;
        if (g.bubbles.every((o) => gap({ ...b, r }, o) >= cfg.SPAWN_GAP)) { b.hard = true; b.grow = 0; b.r = r; }
      }
      g.nextId++;
      g.bubbles.push(b);
      return b;
    }
  }
  return null;
}

/** Avance le temps. Renvoie la liste des événements (naissances, accidents, fin). */
export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  const { cfg } = g;
  g.t += dt;
  g.timeLeft -= dt * (1 + (cfg.DRAIN_GROW || 0) * g.t); // en Sursis, le temps file de plus en plus vite
  if (g.timeLeft <= 0) { g.timeLeft = 0; g.over = true; ev.push({ type: 'over' }); return ev; }
  g.nextSpawn -= dt;
  if (g.nextSpawn <= 0) {
    const p = Math.min(1, g.t / (cfg.RAMP ?? cfg.DURATION));
    g.nextSpawn += cfg.SPAWN_START + (cfg.SPAWN_END - cfg.SPAWN_START) * p;
    const b = trySpawn(g);
    if (b) ev.push({ type: 'spawn', b });
  }
  for (const b of g.bubbles) {
    // les parois bloquent la croissance : la bulle grossit jusqu'à toucher le bord, sans le dépasser
    b.r = Math.min(b.r + b.grow * dt, cfg.R_MAX);
    b.x = Math.min(Math.max(b.x, b.r), cfg.JAR_W - b.r);
    b.y = Math.min(Math.max(b.y, b.r), cfg.JAR_H - b.r);
  }
  // la bulle ×2 s'efface au bout de BONUS_LIFE secondes, ou si une bulle qui gonfle la touche
  for (const b of g.bubbles.filter((o) => o.bonus)) {
    if (g.t - b.born > g.cfg.BONUS_LIFE || g.bubbles.some((o) => o !== b && gap(b, o) <= 0)) {
      g.bubbles = g.bubbles.filter((o) => o !== b);
      ev.push({ type: 'expire', b });
    }
  }
  // une bulle trop grosse, ou deux bulles qui se touchent : éclatement en chaîne, sans points
  for (let guard = 0; guard < 50; guard++) {
    let culprit = g.bubbles.find((b) => !b.hard && b.r >= cfg.R_MAX);
    if (!culprit) {
      outer: for (let i = 0; i < g.bubbles.length; i++)
        for (let j = i + 1; j < g.bubbles.length; j++)
          if (gap(g.bubbles[i], g.bubbles[j]) <= 0) { culprit = g.bubbles[i].hard ? g.bubbles[j] : g.bubbles[i]; break outer; }
    }
    if (!culprit) break;
    ev.push(burst(g, culprit, false));
  }
  return ev;
}
