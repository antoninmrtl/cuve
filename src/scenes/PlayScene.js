// Scène de jeu : bulles, bocal, boucle de 60 s. Les règles vivent dans src/core, l'interface dans ui.js.
import { CONFIG } from '../core/config.js';
import { createGame, makeRng, step, tap, ripeness, bubbleValue, timeToTouch, bubbleAt } from '../core/rules.js';
import { computeLayout, toScreen, toWorld } from './layout.js';
import { playHarvest, playAccident, playMiss, playClear, playExpire } from './effects.js';
import { makeTextures, makeJarTexture, bubbleColor, FONT, FONT_TEXT, INK } from './art.js';
import { Hud, Overlay, SidePanels } from './ui.js';
import { VERSION } from '../platform/version.js';
import { unlockAudio } from '../platform/audio.js';
import { loadBest, loadScores, addScore, loadMode, saveMode, loadDaily, addDaily, streak, loadPseudo, savePseudo } from '../platform/storage.js';
import { t, modeName, modeDesc, shortDate, getLang, setLang, tutoPage } from '../platform/i18n.js';
import { MODES, modeById, modeConfig, todayKey, seedOf } from '../core/modes.js';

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
    this.hint = this.add.text(0, 0, t('hint'), { fontFamily: FONT_TEXT, fontStyle: '500', color: INK.nightCss, align: 'center', stroke: '#ffffff', strokeThickness: 6 })
      .setOrigin(0.5).setDepth(7).setAlpha(0);
    this.overlay = new Overlay(this);
    this.side = new SidePanels(this);
    this.version = this.add.text(0, 0, `v${VERSION}`, { fontFamily: FONT_TEXT, fontStyle: '500', color: INK.nightCss }).setOrigin(1, 1).setDepth(35).setAlpha(0.55);

    this.input.on('pointerdown', (p) => this.onPointer(p));
    this.input.keyboard?.on('keydown-SPACE', () => this.onKey());
    this.input.keyboard?.on('keydown-ENTER', () => this.onKey());
    this.input.keyboard?.on('keydown-LEFT', () => this.shiftMode(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.shiftMode(1));
    this.scale.on('resize', () => this.relayout());
    this.relayout();
    this.showTitle();
    const el = document.getElementById('pseudo'); // champ pseudo : sauvegarde à chaque frappe
    if (el) {
      el.addEventListener('input', () => savePseudo(el.value));
      el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') el.blur(); });
      // Saisie : le champ se fixe en haut de l'écran, au-dessus du clavier (classe CSS « editing »)
      el.addEventListener('focus', () => el.classList.add('editing'));
      el.addEventListener('blur', () => {
        el.value = savePseudo(el.value);
        el.classList.remove('editing');
        window.scrollTo(0, 0); // Safari peut laisser la page décalée après le clavier
        window.dispatchEvent(new Event('resize')); // recalcul de la taille, ignoré pendant la saisie
        this.relayout();
      });
    }
    window.__cuve = this; // pour les tests automatiques
  }

  relayout() {
    this.L = computeLayout(this.scale.width, this.scale.height, CONFIG);
    const L = this.L;
    const pad = makeJarTexture(this, L.jarW, L.jarH, L.u);
    this.jar.setTexture('jar').setPosition(L.jarX - pad, L.jarY - pad);
    this.hud.layout(L);
    this.overlay.layout(L);
    this.version.setFontSize(Math.round(12 * L.u)).setPosition(L.w - 8 * L.u, L.h - 6 * L.u); // coin bas droit
    this.refreshSide();
  }

  resetFizz(f, anywhere = false) {
    f.fx = Math.random(); f.fy = anywhere ? Math.random() : 1.02;
    f.speed = 0.03 + Math.random() * 0.05; f.size = 2 + Math.random() * 3;
    f.setAlpha(0.5 + Math.random() * 0.4);
  }

  /** Écran d'accueil du mode choisi : onglets de modes, règle du mode, ses meilleurs scores. */
  showTitle() {
    this.refreshSide();
    this.mode = 'title';
    if (this.gm.daily) {
      const today = todayKey(), days = loadDaily(), n = streak(days, today);
      this.best = days[today]?.s || 0;
      const lines = `${modeDesc(this.gm)}\n${n ? t('streak', n) : t('streakNone')}`;
      return this.overlay.show('Cuve', lines, t('play'), this.dailyTable(days, today), this.tabs(), t('recent'), true);
    }
    this.best = loadBest(this.gm.id);
    this.overlay.show('Cuve', modeDesc(this.gm), t('play'), this.table(loadScores(this.gm.id)), this.tabs(), t('best'), true);
    const el = document.getElementById('pseudo');
    if (el) { el.placeholder = t('pseudo'); if (document.activeElement !== el) el.value = loadPseudo(); }
  }

  tabs() {
    const daily = MODES.find((m) => m.daily);
    return { names: MODES.filter((m) => !m.daily).map(modeName), extra: daily && modeName(daily), selected: MODES.indexOf(this.gm), lang: t('other') };
  }

  /** Défi : les 5 derniers jours joués (date, score) à la place du top 5. */
  dailyTable(days, today) {
    return Object.keys(days).sort().reverse().slice(0, 5).map((k) => ({ rank: k === today ? t('today') : shortDate(k), s: days[k].s, c: days[k].c, me: k === today }));
  }

  selectMode(i) {
    const m = MODES[(i + MODES.length) % MODES.length];
    if (m === this.gm && this.mode === 'title') return;
    this.gm = m;
    saveMode(m.id);
    this.g = createGame(Math.random, modeConfig(m)); // HUD du nouveau mode, bocal vide
    this.showTitle();
  }

  /** Bascule français / anglais et redessine l'écran courant. */
  toggleLang() {
    setLang(getLang() === 'fr' ? 'en' : 'fr');
    this.hint.setText(t('hint'));
    this.showTitle(); // l'écran se redessine dans la nouvelle langue (la partie est déjà enregistrée)
  }

  shiftMode(d) { if (this.mode === 'title' || this.mode === 'over') this.selectMode(MODES.indexOf(this.gm) + d); }

  /** Panneaux latéraux (16:9) : règles à gauche, meilleurs scores du mode à droite. */
  refreshSide() {
    if (!this.side || !this.L) return;
    let lines;
    if (this.gm.daily) {
      const days = loadDaily(), today = todayKey();
      lines = this.dailyTable(days, today).map((e) => `${e.rank}   ${e.s}`).join('\n');
    } else {
      lines = this.table(loadScores(this.gm.id)).map((e) => `${e.rank}.  ${e.s}${e.n ? '   ' + e.n : ''}`).join('\n');
    }
    this.side.update(this.L, t('sideRules'), t('best'), `${modeName(this.gm)}

${lines || '—'}`);
  }

  /** Tutoriel en 3 cartes : avant la toute première partie, ou via le bouton « Règles ». */
  showTuto(i) {
    this.mode = 'tuto';
    this.tutoPageIndex = i;
    const [title, text] = tutoPage(i);
    this.overlay.show(title, text, i < 2 ? t('next') : t('play'), [], null, '', false, true);
  }

  nextTuto() {
    if (this.tutoPageIndex < 2) return this.showTuto(this.tutoPageIndex + 1);
    try { localStorage.setItem('cuve.tuto', '1'); } catch { /* ignoré */ }
    this.tutoSeen = true;
    this.start();
  }

  start() {
    if (!this.tutoSeen) {
      try { this.tutoSeen = localStorage.getItem('cuve.tuto') === '1'; } catch { /* navigation privée */ }
      if (!this.tutoSeen) return this.showTuto(0);
    }
    const rng = this.gm.daily ? makeRng(seedOf(todayKey())) : Math.random; // défi : même cuve pour tous ce jour-là
    this.g = createGame(rng, modeConfig(this.gm));
    this.shownScore = 0;
    this.mode = 'play';
    this.overlay.hide();
  }

  /** Lignes du tableau des scores (5 premiers) ; `id` = partie à surligner. */
  table(list, id = 0) {
    return list.slice(0, 5).map((e, i) => ({ rank: i + 1, s: e.s, c: e.c, n: e.n, me: e.id === id }));
  }

  finish() {
    this.mode = 'over';
    this.time.delayedCall(0, () => this.refreshSide());
    const s = this.g.score;
    if (this.gm.daily) {
      const today = todayKey();
      const { days, improved } = addDaily(today, s, this.g.bestChain);
      this.best = days[today]?.s || 0;
      this.canRestartAt = this.time.now + 600;
      const n = streak(days, today);
      const place = improved ? t('dayBest') : t('dayYour', this.best);
      return this.overlay.show(String(s), `${place}\n${t('streak', n)}`, t('again'), this.dailyTable(days, today), this.tabs(), t('recent'));
    }
    const { list, rank, id } = addScore(this.gm.id, s, this.g.bestChain, loadPseudo());
    this.best = list[0]?.s || 0;
    this.canRestartAt = this.time.now + 600;
    const place = rank === 1 ? t('newRecord') : rank ? t('rank', rank) : t('outOfTop');
    this.overlay.show(String(s), `${place}\n${t('longest', this.g.bestChain)}`, t('again'), this.table(list, id), this.tabs());
  }

  onKey() {
    if (document.activeElement?.id === 'pseudo') return; // on est en train d'écrire son pseudo
    unlockAudio();
    if (this.mode === 'tuto') return this.nextTuto();
    if (this.mode === 'title' || (this.mode === 'over' && this.time.now >= this.canRestartAt)) this.start();
  }

  onPointer(p) {
    const el = document.getElementById('pseudo');
    if (document.activeElement === el) return el.blur(); // tap à côté du champ : ferme juste le clavier
    unlockAudio();
    if (this.mode === 'tuto') return this.onKey();
    if (this.mode === 'title' || this.mode === 'over') {
      if (this.overlay.langAt(p.x, p.y)) return this.toggleLang();
      if (this.overlay.rulesAt(p.x, p.y)) return this.showTuto(0);
      const tab = this.overlay.tabAt(p.x, p.y);
      if (tab >= 0) return this.selectMode(tab);
      return this.onKey();
    }
    if (this.mode !== 'play') return;
    const w = toWorld(this.L, p.x, p.y);
    const ev = tap(this.g, w.x, w.y);
    if (!ev) return playMiss(this, p.x, p.y);
    if (ev.type === 'clear') playClear(this, this.L, ev); else playHarvest(this, this.L, this.g, ev);
    this.hud.bump();
    if (ev.gain >= 0.1) this.hud.gain(ev.gain);
    if (this.g.over) { this.mode = 'ending'; this.time.delayedCall(1100, () => this.finish()); } // laisser la chaîne finir
  }

  /** Ce que le HUD affiche à droite selon le mode : secondes ou coups restants. */
  hudRight() {
    const g = this.g, cfg = g.cfg;
    if (Number.isFinite(g.tapsLeft)) { // Dix coups : le texte compte les taps, la barre montre les 90 s
      const left = Math.max(0, g.timeLeft);
      return { text: t('taps', g.tapsLeft), frac: left / cfg.DURATION, hurry: g.tapsLeft <= 2 || left <= 10 };
    }
    const left = Math.max(0, g.timeLeft);
    const full = cfg.TIME_START ? 30 : cfg.DURATION; // Sursis : barre pleine à 30 s
    return { text: String(Math.ceil(left)), frac: Math.min(1, left / full), hurry: left <= (cfg.TIME_START ? 5 : 10) };
  }

  update(_, deltaMs) {
    const slow = this.time.now < (this.slowUntil || 0) ? 0.25 : 1; // ralenti des grosses chaînes
    const dt = Math.min(deltaMs / 1000, 0.05) * slow;
    if (this.mode === 'play') {
      for (const ev of step(this.g, dt)) {
        if (ev.type === 'accident') playAccident(this, this.L, ev);
        if (ev.type === 'expire') playExpire(this, this.L, ev.b);
        if (ev.type === 'over') this.finish();
      }
    }
    this.updateHover();
    this.drawFizz(dt);
    this.drawBubbles();
    const showHint = this.mode === 'play' && this.g.score === 0 && this.g.t < 12;
    this.hint.setAlpha(Phaser.Math.Linear(this.hint.alpha, showHint ? 1 : 0, 0.1))
      .setFontSize(Math.round(18 * this.L.u)).setWordWrapWidth(this.L.jarW - 40 * this.L.u).setPosition(this.L.w / 2, this.L.jarY + this.L.jarH * 0.85);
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
      else onBtn = this.overlay.overButton(p.x, p.y) || this.overlay.tabAt(p.x, p.y) >= 0 || this.overlay.langAt(p.x, p.y) || this.overlay.rulesAt(p.x, p.y);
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
        body: this.add.image(0, 0, b.hard ? 'urchin' : b.bonus ? 'star' : 'bubble').setDepth(3),
        outline: this.add.image(0, 0, b.hard ? 'urchinline' : b.bonus ? 'starline' : 'outline').setDepth(4).setTint(INK.night),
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
      const danger = this.mode === 'play' && !b.hard && !b.bonus ? timeToTouch(g, b) : 9;
      const d = danger < DANGER ? 1 - danger / DANGER : 0;
      const shake = d * 1.8 * L.scale;
      const s = toScreen(L, b.x + Math.sin(now * 0.047 + b.id) * shake, b.y + Math.cos(now * 0.053 + b.id) * shake);
      const appear = Math.min(1, (now - v.born) / 260);
      const pop = appear < 1 ? Phaser.Math.Easing.Back.Out(appear) : 1;
      const r = b.r * L.scale * pop * (b.id === this.hoverId ? 1.07 : 1);
      const col = bubbleColor(k);
      if (b.hard || b.bonus) { // piège (oursin rouge « − ») ou bonus (étoile jaune « ×2 »)
        const spin = b.bonus ? now * 0.03 : ((b.id * 37) % 30);
        const left = b.bonus ? g.cfg.BONUS_LIFE - (g.t - b.born) : 9;
        const blink = left < 2 && Math.sin(now * 0.03) > 0 ? 0.35 : 1; // l'étoile clignote avant de partir
        const size = 2.7 * r * (b.bonus ? 1 + 0.06 * Math.sin(now * 0.008) : 1);
        v.body.setPosition(s.x, s.y).setDisplaySize(size, size).setAngle(spin).setTint(b.hard ? INK.red : INK.gold).setAlpha(blink);
        v.outline.setPosition(s.x + 2 * L.u, s.y + 1.5 * L.u).setDisplaySize(size, size).setAngle(spin).setAlpha(blink);
        v.shine.setVisible(false); v.ring.setVisible(false);
        v.label.setVisible(true).setText(b.hard ? '−' : '×2').setColor(b.hard ? '#ffffff' : INK.nightCss)
          .setFontSize(Math.round(r * (b.hard ? 1.1 : 0.75))).setPosition(s.x, s.y + r * 0.06).setAlpha(blink);
        continue;
      }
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
