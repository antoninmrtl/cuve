// Sensations : éclatements colorés, secousses, textes flottants, sons. Ne touche jamais aux règles.
import { popNote, accidentSound, chainChord } from '../platform/audio.js';
import { toScreen } from './layout.js';
import { ripeness } from '../core/rules.js';
import { FONT, PALETTE, bubbleColor } from './art.js';

const STEP_MS = 75; // délai entre deux bulles d'une chaîne : on voit la chaîne courir

export function floatText(scene, x, y, text, { size = 22, color = '#ffffff', rise = 50, dur = 850 } = {}) {
  const u = scene.L.u;
  const t = scene.add.text(x, y, text, {
    fontFamily: FONT, fontSize: `${Math.round(size * u)}px`, fontStyle: '800', color,
    stroke: PALETTE.ink, strokeThickness: Math.round(5 * u),
  }).setOrigin(0.5).setDepth(20).setScale(0.5);
  scene.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: t, y: y - rise * u, alpha: 0, delay: dur * 0.45, duration: dur * 0.55, onComplete: () => t.destroy() });
}

function burstAt(scene, x, y, r, color, sparks = 8) {
  const ring = scene.add.image(x, y, 'ring').setTint(color).setDisplaySize(2 * r, 2 * r).setDepth(10);
  scene.tweens.add({ targets: ring, scale: ring.scale * 1.6, alpha: 0, duration: 300, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
  const flash = scene.add.image(x, y, 'dot').setDisplaySize(2.4 * r, 2.4 * r).setDepth(9).setAlpha(0.7);
  scene.tweens.add({ targets: flash, alpha: 0, duration: 140, onComplete: () => flash.destroy() });
  for (let i = 0; i < sparks; i++) {
    const a = (i / sparks) * Math.PI * 2 + Math.random() * 0.6;
    const d = r * (1.2 + Math.random() * 0.9);
    const sz = Math.max(6, r * (0.25 + Math.random() * 0.2));
    const p = scene.add.image(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, 'dot').setTint(color).setDisplaySize(sz, sz).setDepth(11);
    scene.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d + r * 0.3, alpha: 0, scale: p.scale * 0.3, duration: 380 + Math.random() * 200, ease: 'Quad.easeOut', onComplete: () => p.destroy() });
  }
}

/** Récolte : chaque bulle éclate à son tour, une note plus haute à chaque maillon. */
export function playHarvest(scene, L, g, ev) {
  const n = ev.chain.length;
  ev.chain.forEach(({ b }, i) => {
    const s = toScreen(L, b.x, b.y);
    const k = ripeness(g, b);
    scene.time.delayedCall(i * STEP_MS, () => {
      burstAt(scene, s.x, s.y, b.r * L.scale, bubbleColor(k));
      popNote(i, k);
    });
  });
  const s0 = toScreen(L, ev.chain[0].b.x, ev.chain[0].b.y);
  scene.time.delayedCall((n - 1) * STEP_MS + 60, () => {
    floatText(scene, s0.x, s0.y, `+${ev.points}`, { size: 20 + Math.min(24, n * 3) });
    if (n >= 3) {
      floatText(scene, L.w / 2, L.jarY + L.jarH * 0.2, `CHAÎNE ×${n}`, { size: 30 + Math.min(18, n * 2), color: PALETTE.gold, rise: 30, dur: 1200 });
      chainChord(n);
    }
    if (n >= 2) scene.cameras.main.shake(110 + 25 * n, Math.min(0.012, 0.0025 * n));
  });
}

/** Accident : les bulles éclatent seules, en gris, son sourd, rien ne rapporte. */
export function playAccident(scene, L, ev) {
  ev.chain.forEach(({ b }, i) => {
    const s = toScreen(L, b.x, b.y);
    scene.time.delayedCall(i * STEP_MS, () => burstAt(scene, s.x, s.y, b.r * L.scale, PALETTE.lost, 5));
  });
  accidentSound();
  const s0 = toScreen(L, ev.chain[0].b.x, ev.chain[0].b.y);
  floatText(scene, s0.x, s0.y, ev.chain.length > 1 ? `perdu ×${ev.chain.length}` : 'perdu', { size: 17, color: PALETTE.lostText, rise: 30 });
  scene.cameras.main.shake(90, 0.003);
}
