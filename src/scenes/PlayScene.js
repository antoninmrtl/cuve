// Scène unique du prototype : écran titre, partie de 60 s, écran de fin. Rendu gris, à jeter.
import { CONFIG } from '../core/config.js';
import { createGame, step, tap, ripeness, bubbleValue, timeToTouch } from '../core/rules.js';
import { computeLayout, toScreen, toWorld } from './layout.js';
import { playHarvest, playAccident } from './effects.js';
import { unlockAudio } from '../platform/audio.js';
import { loadBest, saveBest } from '../platform/storage.js';

const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
const RES = Math.min(3, window.devicePixelRatio || 1);
const DANGER = 0.7; // s avant éclatement : la bulle tremble et rougit
const txt = (scene, size, color = '#ffffff', weight = '700') =>
  scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: `${size}px`, fontStyle: weight, color, resolution: RES, align: 'center' });

export class PlayScene extends Phaser.Scene {
  constructor() { super('play'); }

  create() {
    this.mode = 'title';
    this.g = createGame(Math.random, CONFIG);
    this.best = loadBest();
    this.shownScore = 0;
    this.canRestartAt = 0;

    this.gfx = this.add.graphics();
    this.valuePool = [];
    this.hud = {
      score: txt(this, 30).setOrigin(0, 0.5),
      time: txt(this, 30).setOrigin(1, 0.5),
      debug: txt(this, 12, '#8a8f98', '500').setOrigin(0.5, 0.5),
    };
    this.overlay = this.add.rectangle(0, 0, 10, 10, 0x000000, 0.6).setOrigin(0).setDepth(30);
    this.title = txt(this, 44).setOrigin(0.5).setDepth(31);
    this.sub = txt(this, 18, '#c9ced6', '500').setOrigin(0.5).setDepth(31).setLineSpacing(8);

    this.input.on('pointerdown', (p) => this.onPointer(p));
    this.scale.on('resize', () => this.relayout());
    this.relayout();
    this.showTitle();
    window.__cuve = this; // pour les tests automatiques
  }

  relayout() {
    const { width: w, height: h } = this.scale;
    this.L = computeLayout(w, h, CONFIG);
    const L = this.L;
    const fs = Math.round(Math.min(34, Math.max(22, L.hudH * 0.36)));
    const pad = Math.max(L.jarX, 16);
    this.hud.score.setFontSize(fs).setPosition(pad, L.hudY + L.hudH * 0.4);
    this.hud.time.setFontSize(fs).setPosition(w - pad, L.hudY + L.hudH * 0.4);
    this.hud.debug.setPosition(w / 2, L.hudY + L.hudH * 0.74);
    this.overlay.setSize(w, h);
    this.title.setFontSize(Math.round(Math.min(56, w * 0.11))).setPosition(w / 2, h * 0.38);
    this.sub.setFontSize(Math.round(Math.min(20, Math.max(15, w * 0.045)))).setPosition(w / 2, h * 0.56).setWordWrapWidth(w * 0.85);
  }

  showTitle() {
    this.setOverlay(true, 'CUVE', 'Touche pour commencer');
  }

  setOverlay(on, title = '', sub = '') {
    this.overlay.setVisible(on);
    this.title.setVisible(on).setText(title);
    this.sub.setVisible(on).setText(sub);
  }

  start() {
    this.g = createGame(Math.random, CONFIG);
    this.shownScore = 0;
    this.mode = 'play';
    this.setOverlay(false);
  }

  finish() {
    this.mode = 'over';
    const s = this.g.score;
    const record = s > this.best;
    if (record) { this.best = s; saveBest(s); }
    this.canRestartAt = this.time.now + 600;
    this.setOverlay(true, `${s}`, `${record ? 'Nouveau record !' : `Record : ${this.best}`}\nPlus longue chaîne : ${this.g.bestChain}\n\nTouche pour rejouer`);
    this.tweens.add({ targets: this.title, scale: { from: 0.6, to: 1 }, duration: 300, ease: 'Back.easeOut' });
  }

  onPointer(p) {
    unlockAudio();
    if (this.mode === 'title') return this.start();
    if (this.mode === 'over') { if (this.time.now >= this.canRestartAt) this.start(); return; }
    const w = toWorld(this.L, p.x, p.y);
    const ev = tap(this.g, w.x, w.y);
    if (ev) {
      playHarvest(this, this.L, this.g, ev);
      this.tweens.add({ targets: this.hud.score, scale: { from: 1.25, to: 1 }, duration: 180 });
    }
  }

  update(_, deltaMs) {
    if (this.mode === 'play') {
      for (const ev of step(this.g, Math.min(deltaMs / 1000, 0.05))) {
        if (ev.type === 'accident') playAccident(this, this.L, ev);
        if (ev.type === 'over') this.finish();
      }
    }
    this.draw();
  }

  draw() {
    const { g, L, gfx } = this;
    gfx.clear();
    gfx.fillStyle(0x2a2d33, 1).fillRoundedRect(L.jarX - 6, L.jarY - 6, L.jarW + 12, L.jarH + 12, 18);
    gfx.lineStyle(2, 0x4a4f58, 1).strokeRoundedRect(L.jarX - 6, L.jarY - 6, L.jarW + 12, L.jarH + 12, 18);

    let vi = 0;
    const now = this.time.now / 1000;
    for (const b of g.bubbles) {
      const k = ripeness(g, b);
      const danger = this.mode === 'play' ? timeToTouch(g, b) : 9;
      const shake = danger < DANGER ? (1 - danger / DANGER) * 1.6 * L.scale : 0;
      const s = toScreen(L, b.x + Math.sin(now * 47 + b.id) * shake, b.y + Math.cos(now * 53 + b.id) * shake);
      const r = b.r * L.scale;
      gfx.fillStyle(0xdfe3ea, 0.12 + 0.45 * k).fillCircle(s.x, s.y, r);
      gfx.lineStyle(Math.max(1.5, 2 * L.scale), danger < DANGER ? 0xff7a59 : 0xffffff, 0.55 + 0.4 * k).strokeCircle(s.x, s.y, r);
      gfx.fillStyle(0xffffff, 0.35).fillCircle(s.x - r * 0.35, s.y - r * 0.35, r * 0.18); // reflet
      if (r >= 15) {
        const t = this.valuePool[vi] || (this.valuePool[vi] = txt(this, 14, '#1c1e22', '800').setOrigin(0.5).setDepth(5));
        t.setVisible(true).setText(String(bubbleValue(g, b))).setPosition(s.x, s.y).setFontSize(Math.round(Math.min(22, r * 0.6)));
        vi++;
      }
    }
    for (let i = vi; i < this.valuePool.length; i++) this.valuePool[i].setVisible(false);

    this.shownScore += (g.score - this.shownScore) * 0.25;
    if (Math.abs(g.score - this.shownScore) < 1) this.shownScore = g.score;
    this.hud.score.setText(String(Math.round(this.shownScore)));
    const left = Math.max(0, Math.ceil(CONFIG.DURATION - g.t));
    this.hud.time.setText(`${left}`).setColor(left <= 10 && this.mode === 'play' ? '#ff9a80' : '#ffffff');
    this.hud.debug.setText(`record ${this.best} · chaîne max ${g.bestChain} · perdues ${g.lost} · bulles ${g.bubbles.length}`);
  }
}
