// Sensations : éclatements colorés, secousses, textes flottants, sons. Ne touche jamais aux règles.
import { popNote, accidentSound, chainChord, missSound } from '../platform/audio.js';
import { toScreen } from './layout.js';
import { ripeness } from '../core/rules.js';
import { FONT, INK, bubbleColor } from './art.js';
import { t } from '../platform/i18n.js';

const STEP_MS = 75; // délai entre deux bulles d'une chaîne : on voit la chaîne courir

export function floatText(scene, x, y, text, { size = 22, color = INK.nightCss, rise = 50, dur = 850 } = {}) {
  const u = scene.L.u;
  const t = scene.add.text(x, y, text, {
    fontFamily: FONT, fontSize: `${Math.round(size * u)}px`, fontStyle: 'normal', color,
    stroke: '#ffffff', strokeThickness: Math.round(5 * u),
  }).setOrigin(0.5).setDepth(20).setScale(0.5);
  scene.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: t, y: y - rise * u, alpha: 0, delay: dur * 0.45, duration: dur * 0.55, onComplete: () => t.destroy() });
}

function burstAt(scene, x, y, r, color, sparks = 8) {
  const ring = scene.add.image(x, y, 'outline').setTint(color).setDisplaySize(2 * r, 2 * r).setDepth(10);
  scene.tweens.add({ targets: ring, scale: ring.scale * 1.6, alpha: 0, duration: 300, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
  for (let i = 0; i < sparks; i++) {
    const a = (i / sparks) * Math.PI * 2 + Math.random() * 0.6;
    const d = r * (1.2 + Math.random() * 0.9);
    const sz = Math.max(6, r * (0.25 + Math.random() * 0.2));
    const p = scene.add.image(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, 'dot').setTint(color).setDisplaySize(sz, sz).setDepth(11);
    scene.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d + r * 0.3, alpha: 0, scale: p.scale * 0.3, duration: 380 + Math.random() * 200, ease: 'Quad.easeOut', onComplete: () => p.destroy() });
  }
}

/** Tap dans le vide : un petit cercle d'encre qui s'efface, pour montrer que le tap a été vu. */
export function playMiss(scene, x, y) {
  const d = 26 * scene.L.u;
  const ring = scene.add.image(x, y, 'outline').setTint(INK.night).setDisplaySize(d, d).setAlpha(0.5).setDepth(12);
  scene.tweens.add({ targets: ring, scale: ring.scale * 0.4, alpha: 0, duration: 220, ease: 'Quad.easeIn', onComplete: () => ring.destroy() });
  missSound();
}

/** Savon dur retiré : bulles rouges, « −15 » en rouge, son sourd : ça coûte. */
export function playClear(scene, L, ev) {
  const b = ev.chain[0].b; const s = toScreen(L, b.x, b.y);
  burstAt(scene, s.x, s.y, b.r * L.scale * 1.2, INK.red, 10);
  floatText(scene, s.x, s.y, ev.points < 0 ? `−${-ev.points}` : '0', { size: 24, color: INK.redCss, rise: 40 });
  accidentSound();
  scene.cameras.main.shake(80, 0.004);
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
    if (ev.chain.some((c) => c.b.bonus)) floatText(scene, s0.x, s0.y - 34 * L.u, '×2', { size: 34, color: INK.goldCss, rise: 50, dur: 1100 });
    if (ev.bonus) { const sb = toScreen(L, ev.bonus.x, ev.bonus.y); burstAt(scene, sb.x, sb.y, ev.bonus.r * L.scale * 1.4, INK.gold, 8); chainChord(n + 3); }
    floatText(scene, s0.x, s0.y, `+${ev.points}`, { size: 20 + Math.min(24, n * 3) });
    if (n >= 6) stamp(scene, L, n);
    else if (n >= 3) floatText(scene, L.w / 2, L.jarY + L.jarH * 0.2, t('bigChain', n), { size: 30 + Math.min(18, n * 2), color: INK.pinkCss, rise: 30, dur: 1200 });
    if (n >= 3) chainChord(n);
    if (n >= 2) scene.cameras.main.shake(110 + 25 * n, Math.min(0.012, 0.0025 * n));
  });
}

/** Grosse chaîne (6+) : un cachet imprimé en deux encres qui tombe sur la cuve, et un court ralenti. */
function stamp(scene, L, n) {
  const u = L.u, x = L.w / 2, y = L.jarY + L.jarH * 0.3, ang = -8 + Math.random() * 6;
  const style = { fontFamily: FONT, fontSize: `${Math.round(Math.min(58, 40 + n * 2) * u)}px`, align: 'center' };
  const back = scene.add.text(x + 4 * u, y + 3 * u, `Chaîne
de ${n}`, { ...style, color: INK.nightCss }).setOrigin(0.5).setDepth(21).setAngle(ang);
  const front = scene.add.text(x, y, `Chaîne
de ${n}`, { ...style, color: INK.pinkCss }).setOrigin(0.5).setDepth(22).setAngle(ang);
  const both = [back, front];
  both.forEach((t) => t.setScale(2.2).setAlpha(0));
  scene.tweens.add({ targets: both, scale: 1, alpha: 1, duration: 170, ease: 'Quad.easeIn', onComplete: () => scene.cameras.main.shake(140, 0.01) });
  scene.tweens.add({ targets: both, alpha: 0, delay: 1100, duration: 350, onComplete: () => both.forEach((t) => t.destroy()) });
  scene.slowUntil = scene.time.now + 160; // ralenti du jeu pendant que le cachet tombe
}

/** La bulle ×2 s'en va (temps écoulé ou touchée) : petit nuage jaune. */
export function playExpire(scene, L, b) {
  const s = toScreen(L, b.x, b.y);
  burstAt(scene, s.x, s.y, b.r * L.scale, INK.gold, 5);
}

/** Accident : les bulles éclatent seules, en gris, son sourd, rien ne rapporte. */
export function playAccident(scene, L, ev) {
  ev.chain.forEach(({ b }, i) => {
    const s = toScreen(L, b.x, b.y);
    scene.time.delayedCall(i * STEP_MS, () => burstAt(scene, s.x, s.y, b.r * L.scale, INK.lost, 5));
  });
  accidentSound();
  const s0 = toScreen(L, ev.chain[0].b.x, ev.chain[0].b.y);
  floatText(scene, s0.x, s0.y, ev.chain.length > 1 ? t('lostN', ev.chain.length) : t('lost'), { size: 17, color: INK.lostCss, rise: 30 });
  scene.cameras.main.shake(90, 0.003);
}
