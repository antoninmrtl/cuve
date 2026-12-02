// Interface : HUD posé sur le carrelage, et étiquette de lessive pour le titre / la fin de partie.
import { FONT, FONT_TEXT, INK } from './art.js';

// '800' = Bagel Fat One (chiffres, titres), '500' = Baloo 2 (phrases)
const text = (scene, weight = '800', color = INK.nightCss) =>
  scene.add.text(0, 0, '', { fontFamily: weight === '800' ? FONT : FONT_TEXT, fontStyle: weight === '800' ? 'normal' : '500', color, align: 'center' });

/** Texte « double impression » : copie rose fluo décalée derrière l'encre nuit. */
class RisoText {
  constructor(scene, parent) {
    this.back = text(scene, '800', INK.pinkCss).setOrigin(0.5);
    this.front = text(scene).setOrigin(0.5);
    parent.add([this.back, this.front]);
  }
  set(str, size, x, y, u) {
    for (const t of [this.back, this.front]) t.setText(str).setFontSize(Math.round(size));
    this.back.setPosition(x + 3 * u, y + 2 * u);
    this.front.setPosition(x, y);
  }
  get targets() { return [this.back, this.front]; }
}

export class Hud {
  constructor(scene) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(15);
    this.score = text(scene).setOrigin(0, 1).setDepth(16);
    this.time = text(scene).setOrigin(1, 1).setDepth(16);
    this.best = text(scene, '500').setOrigin(0, 0.5).setDepth(16);
  }

  layout(L) {
    this.L = L;
    const u = L.u;
    this.score.setFontSize(Math.round(40 * u));
    this.time.setFontSize(Math.round(40 * u));
    this.best.setFontSize(Math.round(14 * u));
  }

  update(score, right, frac, best, hurry) {
    const { L, g } = this; const u = L.u;
    const base = L.jarY - 30 * u; // ligne de pied des chiffres
    this.score.setText(String(score)).setPosition(L.jarX + 2 * u, base);
    this.time.setText(right).setColor(hurry ? INK.pinkCss : INK.nightCss).setPosition(L.jarX + L.jarW - 2 * u, base);
    this.best.setText(`Record ${best}`).setPosition(L.jarX + this.score.width + 14 * u, base - 14 * u);
    this.best.setVisible(this.best.x + this.best.width < this.time.x - this.time.width - 10 * u);
    // barre de temps : un trait d'encre droit
    const by = L.jarY - 22 * u, bh = 5 * u, bw = L.jarW;
    g.clear();
    g.fillStyle(INK.night, 0.15).fillRect(L.jarX, by, bw, bh);
    g.fillStyle(hurry ? INK.pink : INK.night, 1).fillRect(L.jarX, by, bw * frac, bh);
  }

  /** Sursis : affiche le temps racheté sous le chrono. */
  gain(sec) {
    const { L } = this; const u = L.u;
    const t = text(this.scene).setOrigin(1, 0).setDepth(17).setColor(INK.pinkCss).setFontSize(Math.round(20 * u))
      .setText(`+${sec.toFixed(1).replace('.', ',')} s`).setPosition(this.time.x, this.time.y + 4 * u);
    this.scene.tweens.add({ targets: t, y: t.y + 18 * u, alpha: 0, delay: 500, duration: 500, onComplete: () => t.destroy() });
  }

  bump() { this.scene.tweens.add({ targets: this.score, scale: { from: 1.18, to: 1 }, duration: 180, ease: 'Back.easeOut' }); }
}

export class Overlay {
  constructor(scene) {
    this.scene = scene;
    this.dim = scene.add.rectangle(0, 0, 10, 10, INK.paper, 0.6).setOrigin(0).setDepth(30);
    this.box = scene.add.container(0, 0).setDepth(31);
    this.g = scene.add.graphics();
    this.box.add(this.g);
    this.title = new RisoText(scene, this.box);
    this.lines = text(scene, '500').setOrigin(0.5).setLineSpacing(4);
    this.btn = text(scene).setOrigin(0.5);
    this.head = text(scene, '500').setOrigin(0.5).setAlpha(0.75);
    this.box.add([this.lines, this.btn, this.head]);
    this.rows = []; // lignes du tableau des scores : { rank, score, chain }
    this.tabTexts = []; this.tabRects = [];
    this.hover = false;
  }

  /** `table` = [{ rank, s, c, me }] : les meilleurs scores, `me` surligne la partie qui vient de finir. */
  show(title, lines, button, table = [], tabs = null) {
    this.content = { title, lines, button, table, tabs };
    this.setVisible(true);
    this.layout(this.L);
    this.scene.tweens.add({ targets: this.box, angle: { from: -7, to: -2 }, scale: { from: 0.85, to: 1 }, duration: 320, ease: 'Back.easeOut' });
  }

  hide() { this.setVisible(false); }
  setVisible(v) { this.visible = v; this.dim.setVisible(v); this.box.setVisible(v); }

  /** Vrai si (x, y) est sur le bouton (survol à la souris ; l'inclinaison de 2° est négligée). */
  overButton(x, y) {
    const b = this.btnRect; if (!b) return false;
    const lx = x - this.box.x, ly = y - this.box.y;
    return lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h;
  }

  layout(L) {
    this.L = L;
    if (!L || !this.content) return;
    const u = L.u;
    const { title, lines, button, table, tabs } = this.content;
    this.dim.setSize(L.w, L.h);
    this.cw = Math.min(300 * u, L.w - 48 * u);
    const tabsH = tabs ? 58 : 0;
    const fit = Math.max(0, Math.floor((L.h / u - 270 - tabsH - 34 - 28) / 28));
    const shown = table.slice(0, Math.min(5, fit));
    const tableH = shown.length ? 34 + shown.length * 28 : 0;
    this.ch = (270 + tabsH + tableH) * u;
    this.box.setPosition(L.w / 2, L.jarY + L.jarH / 2).setAngle(-2);
    const top = -this.ch / 2;
    this.title.set(title, (title.length > 5 ? 56 : 68) * u, 0, top + 66 * u, u);
    this.layoutTabs(tabs, top + 128 * u, u);
    this.lines.setFontSize(Math.round(17 * u)).setText(lines).setWordWrapWidth(this.cw - 40 * u).setPosition(0, top + (142 + tabsH) * u);
    this.layoutTable(shown, top + (188 + tabsH) * u, u);
    const bw = Math.min(200 * u, this.cw - 60 * u), bh = 54 * u;
    this.btnRect = { x: -bw / 2, y: this.ch / 2 - bh - 26 * u, w: bw, h: bh };
    this.btn.setFontSize(Math.round(22 * u)).setText(button).setPosition(0, this.btnRect.y + bh / 2);
    this.draw();
  }

  layoutTabs(tabs, y, u) {
    const names = tabs ? tabs.names : [];
    while (this.tabTexts.length < names.length) { const t = text(this.scene, '500').setOrigin(0.5); this.box.add(t); this.tabTexts.push(t); }
    const inner = this.cw - 32 * u, w = inner / Math.max(1, names.length), h = 46 * u;
    this.tabSel = tabs ? tabs.selected : -1;
    this.tabRects = names.map((_, i) => ({ x: -inner / 2 + i * w, y: y - h / 2, w, h }));
    this.tabTexts.forEach((t, i) => {
      t.setVisible(i < names.length);
      if (i >= names.length) return;
      const r = this.tabRects[i];
      t.setFontSize(Math.round(Math.min(16, (w / u) * 0.17) * u)).setText(names[i]).setPosition(r.x + w / 2, y)
        .setColor(i === this.tabSel ? '#ffffff' : INK.nightCss);
    });
  }

  /** Indice de l'onglet de mode sous (x, y), ou -1. */
  tabAt(x, y) {
    if (!this.visible) return -1;
    const lx = x - this.box.x, ly = y - this.box.y;
    return this.tabRects.findIndex((r) => lx >= r.x && lx <= r.x + r.w && ly >= r.y && ly <= r.y + r.h);
  }

  layoutTable(shown, y0, u) {
    this.head.setVisible(shown.length > 0).setFontSize(Math.round(15 * u)).setText('Meilleurs scores').setPosition(0, y0);
    while (this.rows.length < shown.length) {
      const r = { rank: text(this.scene, '500').setOrigin(0, 0.5), score: text(this.scene).setOrigin(1, 0.5), chain: text(this.scene, '500').setOrigin(1, 0.5) };
      this.box.add([r.rank, r.score, r.chain]);
      this.rows.push(r);
    }
    const x0 = -this.cw / 2 + 30 * u, x1 = this.cw / 2 - 30 * u;
    this.meRow = null;
    this.rows.forEach((r, i) => {
      const e = shown[i];
      [r.rank, r.score, r.chain].forEach((t) => t.setVisible(!!e));
      if (!e) return;
      const y = y0 + 30 * u + i * 28 * u;
      r.rank.setFontSize(Math.round(15 * u)).setText(`${e.rank}.`).setPosition(x0, y);
      r.score.setFontSize(Math.round(20 * u)).setText(String(e.s)).setPosition(x0 + (x1 - x0) * 0.5, y);
      r.chain.setFontSize(Math.round(14 * u)).setText(e.c >= 2 ? `chaîne de ${e.c}` : '').setPosition(x1, y);
      if (e.me) this.meRow = { y: y - 13 * u, h: 26 * u };
    });
  }

  draw() {
    const { g, L, cw, ch } = this; const u = L.u; const b = this.btnRect;
    g.clear();
    g.fillStyle(INK.night, 1).fillRect(-cw / 2 + 3 * u, -ch / 2 + 3 * u, cw, ch); // encre décalée sous l'étiquette
    g.fillStyle(0xffffff, 1).fillRect(-cw / 2, -ch / 2, cw, ch);
    g.lineStyle(2 * u, INK.night, 1).strokeRect(-cw / 2 + 7 * u, -ch / 2 + 7 * u, cw - 14 * u, ch - 14 * u); // filet d'étiquette
    if (this.tabRects.length) { // choix du mode : une piste arrondie, le mode choisi dans une pastille encre nuit
      const a = this.tabRects[0], z = this.tabRects[this.tabRects.length - 1];
      const tx = a.x, ty = a.y, tw = z.x + z.w - a.x, th = a.h;
      g.fillStyle(0xbfddea, 1).fillRoundedRect(tx, ty, tw, th, th / 2);
      g.lineStyle(2 * u, INK.night, 1).strokeRoundedRect(tx + 2 * u, ty + 1.5 * u, tw, th, th / 2); // contour mal calé
      const s = this.tabRects[this.tabSel];
      if (s) {
        const p = 4 * u;
        g.fillStyle(INK.night, 1).fillRoundedRect(s.x + p, s.y + p, s.w - 2 * p, s.h - 2 * p, (s.h - 2 * p) / 2);
      }
    }
    if (this.meRow) g.fillStyle(INK.yellow, 1).fillRoundedRect(-cw / 2 + 16 * u, this.meRow.y, cw - 32 * u, this.meRow.h, this.meRow.h / 2); // ta partie, surlignée
    g.fillStyle(this.hover ? 0xff70c3 : INK.pink, 1).fillRoundedRect(b.x, b.y, b.w, b.h, b.h / 2);
    g.lineStyle(2.5 * u, INK.night, 1).strokeRoundedRect(b.x + 3 * u, b.y + 2 * u, b.w, b.h, b.h / 2); // contour mal calé, façon riso
  }

  setHover(h) { if (h !== this.hover) { this.hover = h; this.draw(); } }
}
