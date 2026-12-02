// Direction artistique (voir DA.md) : affiche riso de lavoir. Palette, police, textures dessinées en code.
export const FONT = '"Bagel Fat One", system-ui, sans-serif'; // chiffres et titres
export const FONT_TEXT = '"Baloo 2", system-ui, sans-serif'; // phrases

export const INK = {
  paper: 0xe4ecee, paperCss: '#E4ECEE',
  night: 0x1f3b73, nightCss: '#1F3B73',
  blue: 0x0078bf, teal: 0x00a19a, yellow: 0xffd400, pink: 0xff48b0, pinkCss: '#FF48B0',
  water: '#BFDDEA', zinc: '#8FA6B2', lost: 0x8a97a8, lostCss: '#5B6B80',
};

// Couleur d'encre selon la taille : bleu (vaut peu) → sarcelle → jaune → rose fluo (vaut beaucoup)
const STOPS = [[0, INK.blue], [0.35, INK.teal], [0.68, INK.yellow], [0.9, INK.pink], [1, INK.pink]];
export function bubbleColor(k) {
  for (let i = 1; i < STOPS.length; i++) {
    const [k1, c1] = STOPS[i];
    if (k <= k1) {
      const [k0, c0] = STOPS[i - 1];
      const t = k1 === k0 ? 1 : (k - k0) / (k1 - k0);
      const ch = (s) => Math.round(((c0 >> s) & 255) + (((c1 >> s) & 255) - ((c0 >> s) & 255)) * t);
      return (ch(16) << 16) | (ch(8) << 8) | ch(0);
    }
  }
  return STOPS[STOPS.length - 1][1];
}

function canvasTex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h);
  draw(tex.getContext(), w, h);
  tex.refresh();
}

/** Textures blanches (teintées ensuite) : aplat avec trame, reflet, contour, anneau pointillé, point. */
export function makeTextures(scene) {
  canvasTex(scene, 'bubble', 256, 256, (c, s) => {
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 2, 0, Math.PI * 2); c.fill();
    // trame de points en bas à droite : l'ombre « imprimée »
    c.save(); c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 2, 0, Math.PI * 2); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.28)';
    const step = 13;
    for (let y = 0; y < s; y += step) for (let x = (y / step) % 2 ? step / 2 : 0; x < s; x += step) {
      const d = Math.hypot(x - s * 0.28, y - s * 0.26) / s; // plus loin du reflet = points plus gros
      const r = Math.max(0, (d - 0.42) * 11);
      if (r > 0.4) { c.beginPath(); c.arc(x, y, Math.min(r, step * 0.45), 0, Math.PI * 2); c.fill(); }
    }
    c.restore();
  });
  canvasTex(scene, 'shine', 256, 256, (c, s) => { // reflet = papier laissé blanc (réserve)
    c.fillStyle = INK.paperCss;
    c.beginPath(); c.ellipse(s * 0.33, s * 0.3, s * 0.13, s * 0.07, -0.7, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(s * 0.22, s * 0.44, s * 0.03, 0, Math.PI * 2); c.fill();
  });
  canvasTex(scene, 'outline', 256, 256, (c, s) => {
    c.strokeStyle = '#ffffff'; c.lineWidth = 7;
    c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 5, 0, Math.PI * 2); c.stroke();
  });
  canvasTex(scene, 'dashed', 128, 128, (c, s) => {
    c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.setLineDash([11, 8]);
    c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 4, 0, Math.PI * 2); c.stroke();
  });
  canvasTex(scene, 'soap', 256, 176, (c, w, h) => { // pain de savon dur : blanc, lettres gravées en creux
    c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 54); c.fill();
    c.strokeStyle = 'rgba(31,59,115,0.35)'; c.lineWidth = 7; c.beginPath(); c.roundRect(30, 28, w - 60, h - 56, 34); c.stroke();
    c.fillStyle = 'rgba(31,59,115,0.35)';
    for (const x of [0.36, 0.5, 0.64]) { c.beginPath(); c.arc(w * x, h / 2, 9, 0, Math.PI * 2); c.fill(); }
  });
  canvasTex(scene, 'soapline', 256, 176, (c, w, h) => {
    c.strokeStyle = '#ffffff'; c.lineWidth = 8; c.beginPath(); c.roundRect(6, 6, w - 12, h - 12, 52); c.stroke();
  });
  canvasTex(scene, 'dot', 32, 32, (c, s) => {
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 1, 0, Math.PI * 2); c.fill();
  });
}

/** La cuve en zinc (bord épais, rivets, eau tramée), redessinée quand l'écran change de taille. */
export function makeJarTexture(scene, w, h, u) {
  const rim = Math.round(9 * u);
  const W = Math.ceil(w + 2 * rim), H = Math.ceil(h + 2 * rim), R = 14 * u;
  if (scene.textures.exists('jar')) scene.textures.remove('jar');
  const tex = scene.textures.createCanvas('jar', W, H);
  const c = tex.getContext();
  const rr = (x, y, ww, hh, r) => { c.beginPath(); c.roundRect(x, y, ww, hh, r); };
  rr(0, 0, W, H, R + rim); c.fillStyle = INK.zinc; c.fill();                 // bord en zinc
  rr(rim, rim, W - 2 * rim, H - 2 * rim, R); c.fillStyle = INK.water; c.fill(); // eau
  c.save(); rr(rim, rim, W - 2 * rim, H - 2 * rim, R); c.clip();
  c.fillStyle = 'rgba(0,120,191,0.16)';                                         // trame bleue sur l'eau, plus dense en bas
  const step = 9 * u;
  for (let y = rim; y < H; y += step) for (let x = rim + ((y / step) % 2 ? step / 2 : 0); x < W; x += step) {
    const r = 0.4 * u + (y / H) * 1.6 * u;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  c.lineWidth = 2.5 * u; c.strokeStyle = INK.nightCss;                          // contours encre nuit, légèrement décalés
  rr(1.5 * u + 1, 2 * u + 1, W - 3 * u - 2, H - 3 * u - 2, R + rim); c.stroke();
  rr(rim + 2 * u, rim + 1.5 * u, W - 2 * rim, H - 2 * rim, R); c.stroke();
  c.fillStyle = INK.nightCss;                                                    // rivets
  for (const [x, y] of [[W * 0.3, rim / 2], [W * 0.7, rim / 2], [W * 0.3, H - rim / 2], [W * 0.7, H - rim / 2]]) {
    c.beginPath(); c.arc(x + u, y + u, 2 * u, 0, Math.PI * 2); c.fill();
  }
  tex.refresh();
  return rim;
}
