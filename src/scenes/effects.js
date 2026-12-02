// Sensations : éclatements, secousses, textes flottants, sons. Ne touche jamais aux règles.
import { popNote, accidentSound, chainChord } from '../platform/audio.js';
import { toScreen } from './layout.js';
import { ripeness } from '../core/rules.js';

const STEP_MS = 75;          // délai entre deux bulles d'une chaîne (on « voit » la chaîne courir)
const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
const RES = Math.min(3, window.devicePixelRatio || 1);

export function floatText(scene, x, y, text, { size = 22, color = '#ffffff', rise = 50, dur = 800 } = {}) {
  const t = scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${Math.round(size)}px`, fontStyle: '700', color, resolution: RES })
    .setOrigin(0.5).setDepth(20).setScale(0.6);
  scene.tweens.add({ targets: t, scale: 1, duration: 120, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: t, y: y - rise, alpha: 0, delay: dur * 0.4, duration: dur * 0.6, onComplete: () => t.destroy() });
}

function burstAt(scene, x, y, r, color, sparks = 6) {
  const ring = scene.add.circle(x, y, r).setStrokeStyle(2, color, 0.9).setDepth(10);
  scene.tweens.add({ targets: ring, scale: 1.5, alpha: 0, duration: 260, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
  for (let i = 0; i < sparks; i++) {
    const a = (i / sparks) * Math.PI * 2 + Math.random() * 0.5;
    const d = r * (1.1 + Math.random() * 0.7);
    const p = scene.add.circle(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, Math.max(1.5, r * 0.12), color, 0.9).setDepth(11);
    scene.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, scale: 0.3, duration: 300 + Math.random() * 150, ease: 'Quad.easeOut', onComplete: () => p.destroy() });
  }
}

/** Récolte : chaque bulle éclate à son tour, une note plus haute à chaque maillon. */
export function playHarvest(scene, L, g, ev) {
  const n = ev.chain.length;
  ev.chain.forEach(({ b, depth }, i) => {
    const s = toScreen(L, b.x, b.y);
    scene.time.delayedCall(depth * STEP_MS, () => {
      burstAt(scene, s.x, s.y, b.r * L.scale, 0xffffff);
      popNote(i, ripeness(g, b));
    });
  });
  const last = Math.max(...ev.chain.map((c) => c.depth));
  const s0 = toScreen(L, ev.chain[0].b.x, ev.chain[0].b.y);
  scene.time.delayedCall(last * STEP_MS + 40, () => {
    floatText(scene, s0.x, s0.y, `+${ev.points}`, { size: 18 + Math.min(22, n * 3) });
    if (n >= 3) {
      floatText(scene, L.w / 2, L.jarY + L.jarH * 0.18, `Chaîne ×${n}`, { size: 26 + Math.min(20, n * 2), color: '#ffd166', rise: 30, dur: 1100 });
      chainChord(n);
    }
    if (n >= 2) scene.cameras.main.shake(100 + 25 * n, Math.min(0.012, 0.002 * n));
  });
}

/** Accident : les bulles éclatent seules, son sourd, rien ne rapporte. */
export function playAccident(scene, L, ev) {
  ev.chain.forEach(({ b, depth }) => {
    const s = toScreen(L, b.x, b.y);
    scene.time.delayedCall(depth * STEP_MS, () => burstAt(scene, s.x, s.y, b.r * L.scale, 0xff7a59, 4));
  });
  accidentSound();
  const s0 = toScreen(L, ev.chain[0].b.x, ev.chain[0].b.y);
  floatText(scene, s0.x, s0.y, ev.chain.length > 1 ? `perdu ×${ev.chain.length}` : 'perdu', { size: 16, color: '#ff9a80', rise: 30 });
  scene.cameras.main.shake(90, 0.003);
}
