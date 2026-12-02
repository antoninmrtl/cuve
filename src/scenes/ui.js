// Interface : HUD posé sur le carrelage, et étiquette de lessive pour le titre / la fin de partie.
import { FONT, INK } from './art.js';

const text = (scene, weight = '800', color = INK.nightCss) =>
  scene.add.text(0, 0, '', { fontFamily: FONT, fontStyle: weight, color, align: 'center' });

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

  update(score, secondsLeft, frac, best, hurry) {
    const { L, g } = this; const u = L.u;
    const base = L.jarY - 30 * u; // ligne de pied des chiffres
    this.score.setText(String(score)).setPosition(L.jarX + 2 * u, base);
    this.time.setText(String(secondsLeft)).setColor(hurry ? INK.pinkCss : INK.nightCss).setPosition(L.jarX + L.jarW - 2 * u, base);
    this.best.setText(`Record ${best}`).setPosition(L.jarX + this.score.width + 14 * u, base - 14 * u);
    this.best.setVisible(this.best.x + this.best.width < this.time.x - this.time.width - 10 * u);
    // barre de temps : un trait d'encre droit
    const by = L.jarY - 22 * u, bh = 5 * u, bw = L.jarW;
    g.clear();
    g.fillStyle(INK.night, 0.15).fillRect(L.jarX, by, bw, bh);
    g.fillStyle(hurry ? INK.pink : INK.night, 1).fillRect(L.jarX, by, bw * frac, bh);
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
    this.box.add([this.lines, this.btn]);
    this.hover = false;
  }

  show(title, lines, button) {
    this.content = { title, lines, button };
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
    const { title, lines, button } = this.content;
    this.dim.setSize(L.w, L.h);
    this.cw = Math.min(300 * u, L.w - 48 * u);
    this.ch = 270 * u;
    this.box.setPosition(L.w / 2, L.jarY + L.jarH / 2).setAngle(-2);
    const top = -this.ch / 2;
    this.title.set(title, (title.length > 5 ? 56 : 68) * u, 0, top + 66 * u, u);
    this.lines.setFontSize(Math.round(17 * u)).setText(lines).setPosition(0, top + 142 * u).setWordWrapWidth(this.cw - 40 * u);
    const bw = Math.min(200 * u, this.cw - 60 * u), bh = 54 * u;
    this.btnRect = { x: -bw / 2, y: this.ch / 2 - bh - 26 * u, w: bw, h: bh };
    this.btn.setFontSize(Math.round(22 * u)).setText(button).setPosition(0, this.btnRect.y + bh / 2);
    this.draw();
  }

  draw() {
    const { g, L, cw, ch } = this; const u = L.u; const b = this.btnRect;
    g.clear();
    g.fillStyle(INK.night, 1).fillRect(-cw / 2 + 3 * u, -ch / 2 + 3 * u, cw, ch); // encre décalée sous l'étiquette
    g.fillStyle(0xffffff, 1).fillRect(-cw / 2, -ch / 2, cw, ch);
    g.lineStyle(2 * u, INK.night, 1).strokeRect(-cw / 2 + 7 * u, -ch / 2 + 7 * u, cw - 14 * u, ch - 14 * u); // filet d'étiquette
    g.fillStyle(this.hover ? 0xff70c3 : INK.pink, 1).fillRect(b.x, b.y, b.w, b.h);
    g.lineStyle(2.5 * u, INK.night, 1).strokeRect(b.x + 3 * u, b.y + 2 * u, b.w, b.h); // contour mal calé, façon riso
  }

  setHover(h) { if (h !== this.hover) { this.hover = h; this.draw(); } }
}
