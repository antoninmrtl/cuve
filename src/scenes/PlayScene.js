// Scène de jeu : bulles, bocal, boucle de 60 s. Les règles vivent dans src/core, l'interface dans ui.js.
import { CONFIG } from '../core/config.js';
import { createGame, step, tap, ripeness, bubbleValue, timeToTouch, bubbleAt } from '../core/rules.js';
import { computeLayout, toScreen, toWorld } from './layout.js';
import { playHarvest, playAccident, playMiss } from './effects.js';
import { makeTextures, makeJarTexture, bubbleColor, FONT, FONT_TEXT, INK } from './art.js';
import { Hud, Overlay } from './ui.js';
import { unlockAudio } from '../platform/audio.js';
import { loadBest, loadScores, addScore, loadMode, saveMode } from '../platform/storage.js';
import { MODES, modeById, modeConfig } from '../core/modes.js';

const DANGER = 0.7;  // s avant éclatement : la bulle tremble et un anneau pointillé tourne
const FIZZ = 18;     // grains de mousse décoratifs qui montent dans l'eau

export class PlayScene extends Phaser.Scene {
  constructor() { super('play'); }

  create() {
    this.mode = 'title';                       // écran : title | play | ending | over
    this.gm = modeById(loadMode());            // mode de jeu choisi
    this.g = createGame(Math.random, modeConfig(this.gm));
    this.best = loadBest(this.gm.id);
    this.shownScore = 0;
    this.canRestartAt = 0;
    this.views = new Map();
    this.hoverId = 0;

    makeTextures(this);
    this.jar = this.add.image(0, 0, '__DEFAULT').setOrigin(0).setDepth(0);
    this.fizz = Array.from({ length: FIZZ }, () => this.add.image(0, 0, 'dot').setDepth(1));
    this.fizz.forEach((f) => this.resetFizz(f, true));
    this.hud = new Hud(this);
    this.hint = this.add.text(0, 0, 'Touche les grosses bulles.\nSi deux bulles se touchent, elles sont perdues.', { fontFamily: FONT_TEXT, fontStyle: '500', color: INK.nightCss, align: 'center' })
      .setOrigin(0.5).setDepth(2).setAlpha(0);
    this.overlay = new Overlay(this);

    this.input.on('pointerdown', (p) => this.onPointer(p));
    this.input.keyboard?.on('keydown-SPACE', () => this.onKey());
    this.input.keyboard?.on('keydown-ENTER', () => this.onKey());
    this.input.keyboard?.on('keydown-LEFT', () => this.shiftMode(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.shiftMode(1));
    this.scale.on('resize', () => this.relayout());
    this.relayout();
    this.showTitle();
    window.__cuve = this; // pour les tests automatiques
  }

  relayout() {
    this.L = computeLayout(this.scale.width, this.scale.height, CONFIG);
    const L = this.L;
    const pad = makeJarTexture(this, L.jarW, L.jarH, L.u);
    this.jar.setTexture('jar').setPosition(L.jarX - pad, L.jarY - pad);
    this.hud.layout(L);
    this.overlay.layout(L);
  }

  resetFizz(f, anywhere = false) {
    f.fx = Math.random(); f.fy = anywhere ? Math.random() : 1.02;
    f.speed = 0.03 + Math.random() * 0.05; f.size = 2 + Math.random() * 3;
    f.setAlpha(0.5 + Math.random() * 0.4);
  }

  /** Écran d'accueil du mode choisi : onglets de modes, règle du mode, ses meilleurs scores. */
  showTitle() {
    this.mode = 'title';
    this.best = loadBest(this.gm.id);
    this.overlay.show('Cuve', this.gm.desc, 'Jouer', this.table(loadScores(this.gm.id)), this.tabs());
  }

  tabs() { return { names: MODES.map((m) => m.name), selected: MODES.indexOf(this.gm) }; }

  selectMode(i) {
    const m = MODES[(i + MODES.length) % MODES.length];
    if (m === this.gm && this.mode === 'title') return;
    this.gm = m;
    saveMode(m.id);
    this.g = createGame(Math.random, modeConfig(m)); // HUD du nouveau mode, bocal vide
    this.showTitle();
  }

  shiftMode(d) { if (this.mode === 'title' || this.mode === 'over') this.selectMode(MODES.indexOf(this.gm) + d); }

  start() {
    this.g = createGame(Math.random, modeConfig(this.gm));
    this.shownScore = 0;
    this.mode = 'play';
    this.overlay.hide();
  }

  /** Lignes du tableau des scores (5 premiers) ; `id` = partie à surligner. */
  table(list, id = 0) {
    return list.slice(0, 5).map((e, i) => ({ rank: i + 1, s: e.s, c: e.c, me: e.id === id }));
  }

  finish() {
    this.mode = 'over';
    const s = this.g.score;
    const { list, rank, id } = addScore(this.gm.id, s, this.g.bestChain);
    this.best = list[0]?.s || 0;
    this.canRestartAt = this.time.now + 600;
    const place = rank === 1 ? 'Nouveau record !' : rank ? `${rank}e meilleur score` : 'Hors du top 10';
    this.overlay.show(String(s), `${place}
Plus longue chaîne : ${this.g.bestChain}`, 'Rejouer', this.table(list, id), this.tabs());
  }

  onKey() {
    unlockAudio();
    if (this.mode === 'title' || (this.mode === 'over' && this.time.now >= this.canRestartAt)) this.start();
  }

  onPointer(p) {
    unlockAudio();
    if (this.mode === 'title' || this.mode === 'over') {
      const t = this.overlay.tabAt(p.x, p.y);
      if (t >= 0) return this.selectMode(t);
      return this.onKey();
    }
    if (this.mode !== 'play') return;
    const w = toWorld(this.L, p.x, p.y);
    const ev = tap(this.g, w.x, w.y);
    if (!ev) return playMiss(this, p.x, p.y);
    playHarvest(this, this.L, this.g, ev);
    this.hud.bump();
    if (ev.gain >= 0.1) this.hud.gain(ev.gain);
    if (this.g.over) { this.mode = 'ending'; this.time.delayedCall(1100, () => this.finish()); } // laisser la chaîne finir
  }

  /** Ce que le HUD affiche à droite selon le mode : secondes ou coups restants. */
  hudRight() {
    const g = this.g, cfg = g.cfg;
    if (Number.isFinite(g.tapsLeft)) { // Dix coups : le texte compte les taps, la barre montre les 90 s
      const left = Math.max(0, g.timeLeft);
      return { text: `${g.tapsLeft} coups`, frac: left / cfg.DURATION, hurry: g.tapsLeft <= 2 || left <= 10 };
    }
    const left = Math.max(0, g.timeLeft);
    const full = cfg.TIME_START ? 30 : cfg.DURATION; // Sursis : barre pleine à 30 s
    return { text: String(Math.ceil(left)), frac: Math.min(1, left / full), hurry: left <= (cfg.TIME_START ? 5 : 10) };
  }

  update(_, deltaMs) {
    const dt = Math.min(deltaMs / 1000, 0.05);
    if (this.mode === 'play') {
      for (const ev of step(this.g, dt)) {
        if (ev.type === 'accident') playAccident(this, this.L, ev);
        if (ev.type === 'over') this.finish();
      }
    }
    this.updateHover();
    this.drawFizz(dt);
    this.drawBubbles();
    const showHint = this.mode === 'play' && this.g.score === 0 && this.g.t < 8;
    this.hint.setAlpha(Phaser.Math.Linear(this.hint.alpha, showHint ? 0.8 : 0, 0.1))
      .setFontSize(Math.round(15 * this.L.u)).setWordWrapWidth(this.L.jarW - 40 * this.L.u).setPosition(this.L.w / 2, this.L.jarY + this.L.jarH * 0.85);
    this.shownScore += (this.g.score - this.shownScore) * 0.25;
    if (Math.abs(this.g.score - this.shownScore) < 1) this.shownScore = this.g.score;
    const r = this.hudRight();
    this.hud.update(Math.round(this.shownScore), r.text, r.frac, this.best, r.hurry && this.mode === 'play');
  }

  /** Souris (PC) : la bulle survolée grossit un peu, le curseur devient une main. */
  updateHover() {
    const p = this.input.activePointer;
    let id = 0, onBtn = false;
    if (p && !p.wasTouch) {
      if (this.mode === 'play') { const w = toWorld(this.L, p.x, p.y); id = bubbleAt(this.g, w.x, w.y)?.id || 0; }
      else onBtn = this.overlay.overButton(p.x, p.y) || this.overlay.tabAt(p.x, p.y) >= 0;
    }
    this.hoverId = id;
    this.overlay.setHover(onBtn);
    this.input.setDefaultCursor(id || onBtn ? 'pointer' : 'default');
  }

  drawFizz(dt) {
    const L = this.L;
    for (const f of this.fizz) {
      f.fy -= f.speed * dt;
      if (f.fy < -0.02) this.resetFizz(f);
      f.setPosition(L.jarX + (f.fx + Math.sin(f.fy * 9 + f.speed * 50) * 0.01) * L.jarW, L.jarY + f.fy * L.jarH).setDisplaySize(f.size * L.u, f.size * L.u);
    }
  }

  view(b) {
    let v = this.views.get(b.id);
    if (!v) {
      const u = this.L.u;
      v = {
        body: this.add.image(0, 0, 'bubble').setDepth(3),
        outline: this.add.image(0, 0, 'outline').setDepth(4).setTint(INK.night),
        shine: this.add.image(0, 0, 'shine').setDepth(4),
        ring: this.add.image(0, 0, 'dashed').setDepth(5).setTint(INK.night).setVisible(false),
        label: this.add.text(0, 0, '', { fontFamily: FONT, color: '#ffffff' }).setOrigin(0.5).setDepth(6),
        born: this.time.now,
      };
      this.views.set(b.id, v);
    }
    return v;
  }

  drawBubbles() {
    const { g, L } = this;
    const now = this.time.now;
    const seen = new Set();
    for (const b of g.bubbles) {
      seen.add(b.id);
      const v = this.view(b);
      const k = ripeness(g, b);
      const danger = this.mode === 'play' ? timeToTouch(g, b) : 9;
      const d = danger < DANGER ? 1 - danger / DANGER : 0;
      const shake = d * 1.8 * L.scale;
      const s = toScreen(L, b.x + Math.sin(now * 0.047 + b.id) * shake, b.y + Math.cos(now * 0.053 + b.id) * shake);
      const appear = Math.min(1, (now - v.born) / 260);
      const pop = appear < 1 ? Phaser.Math.Easing.Back.Out(appear) : 1;
      const r = b.r * L.scale * pop * (b.id === this.hoverId ? 1.07 : 1);
      const col = bubbleColor(k);
      v.body.setPosition(s.x, s.y).setDisplaySize(2 * r, 2 * r).setTint(col);
      v.shine.setPosition(s.x, s.y).setDisplaySize(2 * r, 2 * r);
      v.outline.setPosition(s.x + 2 * L.u, s.y + 1.5 * L.u).setDisplaySize(2 * r, 2 * r); // décalage d'impression
      v.ring.setVisible(d > 0);
      if (d > 0) {
        const pulse = 1.12 + 0.08 * Math.sin(now * 0.025);
        v.ring.setPosition(s.x, s.y).setDisplaySize(2 * r * pulse, 2 * r * pulse).setAlpha(0.4 + 0.6 * d).setAngle(now * 0.12);
      }
      const showLabel = r >= 15 * L.u;
      v.label.setVisible(showLabel);
      if (showLabel) v.label.setText(String(bubbleValue(g, b))).setColor(k > 0.5 && k < 0.84 ? INK.nightCss : '#ffffff').setPosition(s.x, s.y + r * 0.08).setFontSize(Math.round(Math.min(24 * L.u, r * 0.62)));
    }
    for (const [id, v] of this.views) {
      if (!seen.has(id)) { v.body.destroy(); v.outline.destroy(); v.shine.destroy(); v.ring.destroy(); v.label.destroy(); this.views.delete(id); }
    }
  }
}
