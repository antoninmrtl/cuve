// Interface : HUD (score, temps, record) et cartes « titre » / « fin de partie ».
import { FONT, PALETTE, bubbleColor } from './art.js';

const text = (scene, weight = '800') =>
  scene.add.text(0, 0, '', { fontFamily: FONT, fontStyle: weight, color: '#ffffff', align: 'center' });

export class Hud {
  constructor(scene) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(15);
    this.score = text(scene).setOrigin(0, 0.5).setDepth(16);
    this.time = text(scene).setOrigin(0.5, 0.5).setDepth(16);
    this.best = text(scene, '600').setOrigin(0.5, 0.5).setDepth(16).setAlpha(0.85);
  }

  layout(L) {
    this.L = L;
    const u = L.u;
    this.score.setFontSize(Math.round(26 * u));
    this.time.setFontSize(Math.round(22 * u));
    this.best.setFontSize(Math.round(13 * u));
  }

  update(score, secondsLeft, frac, best, hurry) {
    const { L, g } = this; const u = L.u;
    const pillH = 44 * u, pillY = L.hudY + 6 * u, r = pillH / 2;
    this.score.setText(String(score));
    this.time.setText(`${secondsLeft}s`).setColor(hurry ? '#ffd23f' : '#ffffff');
    this.best.setText(`record ${best}`);
    const sw = Math.max(96 * u, this.score.width + 36 * u);
    const tw = Math.max(76 * u, this.time.width + 32 * u);
    g.clear();
    g.fillStyle(PALETTE.pill, 0.45).fillRoundedRect(L.jarX, pillY, sw, pillH, r);
    g.fillStyle(PALETTE.pill, 0.45).fillRoundedRect(L.jarX + L.jarW - tw, pillY, tw, pillH, r);
    this.score.setPosition(L.jarX + 18 * u, pillY + pillH / 2);
    this.time.setPosition(L.jarX + L.jarW - tw / 2, pillY + pillH / 2);
    const midX = (L.jarX + sw + L.jarX + L.jarW - tw) / 2;
    this.best.setPosition(midX, pillY + pillH / 2).setVisible(L.jarW - sw - tw > this.best.width + 12 * u);
    // barre de temps juste au-dessus du bocal
    const by = L.jarY - 13 * u, bh = 6 * u;
    g.fillStyle(0xffffff, 0.18).fillRoundedRect(L.jarX + 8 * u, by, L.jarW - 16 * u, bh, bh / 2);
    if (frac > 0) g.fillStyle(bubbleColor(1 - frac), 1).fillRoundedRect(L.jarX + 8 * u, by, Math.max(bh, (L.jarW - 16 * u) * frac), bh, bh / 2);
  }

  bump() { this.scene.tweens.add({ targets: this.score, scale: { from: 1.25, to: 1 }, duration: 200, ease: 'Back.easeOut' }); }
}

export class Overlay {
  constructor(scene) {
    this.scene = scene;
    this.dim = scene.add.rectangle(0, 0, 10, 10, PALETTE.pill, 0.55).setOrigin(0).setDepth(30);
    this.g = scene.add.graphics().setDepth(31);
    this.title = text(scene).setOrigin(0.5).setDepth(32);
    this.lines = text(scene, '600').setOrigin(0.5).setDepth(32).setLineSpacing(6);
    this.btn = text(scene).setOrigin(0.5).setDepth(33);
    this.hover = false;
  }

  show(title, lines, button) {
    this.content = { title, lines, button };
    this.setVisible(true);
    this.layout(this.L);
    this.scene.tweens.add({ targets: [this.title], scale: { from: 0.6, to: 1 }, duration: 320, ease: 'Back.easeOut' });
  }

  hide() { this.setVisible(false); }
  setVisible(v) { this.visible = v; [this.dim, this.g, this.title, this.lines, this.btn].forEach((o) => o.setVisible(v)); }

  /** Vrai si (x, y) est sur le bouton (pour le survol à la souris). */
  overButton(x, y) { const b = this.btnRect; return !!b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; }

  layout(L) {
    this.L = L;
    if (!L || !this.content) return;
    const u = L.u;
    const { title, lines, button } = this.content;
    this.dim.setSize(L.w, L.h);
    const cw = Math.min(330 * u, L.w - 32 * u);
    const ch = 290 * u;
    const cx = L.w / 2, cy = L.jarY + L.jarH / 2;
    const top = cy - ch / 2;
    this.title.setFontSize(Math.round((title.length > 6 ? 54 : 64) * u)).setText(title).setPosition(cx, top + 70 * u);
    this.title.setStroke(PALETTE.ink, Math.round(6 * u));
    const ctx = this.title.context;
    if (ctx) {
      const grd = ctx.createLinearGradient(0, 0, 0, this.title.height);
      grd.addColorStop(0.15, '#ffe27a'); grd.addColorStop(0.55, '#ff8fb8'); grd.addColorStop(0.95, '#b48cff');
      this.title.setFill(grd);
    }
    this.lines.setFontSize(Math.round(16 * u)).setText(lines).setPosition(cx, top + 150 * u).setWordWrapWidth(cw - 40 * u);
    const bw = Math.min(220 * u, cw - 60 * u), bh = 54 * u;
    this.btnRect = { x: cx - bw / 2, y: top + ch - bh - 28 * u, w: bw, h: bh };
    this.btn.setFontSize(Math.round(20 * u)).setText(button).setPosition(cx, this.btnRect.y + bh / 2);
    this.draw();
  }

  draw() {
    const { g, L } = this; const u = L.u; const b = this.btnRect;
    const cw = Math.min(330 * u, L.w - 32 * u), ch = 290 * u;
    const cx = L.w / 2, cy = L.jarY + L.jarH / 2;
    g.clear();
    g.fillStyle(0x1d1150, 0.94).fillRoundedRect(cx - cw / 2, cy - ch / 2, cw, ch, 28 * u);
    g.lineStyle(2 * u, 0xffffff, 0.25).strokeRoundedRect(cx - cw / 2, cy - ch / 2, cw, ch, 28 * u);
    g.fillStyle(0xb8235f, 1).fillRoundedRect(b.x, b.y + 4 * u, b.w, b.h, b.h / 2); // ombre du bouton
    g.fillStyle(this.hover ? 0xff73b0 : PALETTE.pink, 1).fillRoundedRect(b.x, b.y, b.w, b.h, b.h / 2);
  }

  setHover(h) { if (h !== this.hover) { this.hover = h; this.draw(); } }
}
