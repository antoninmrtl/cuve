// Direction artistique : palette, police et textures dessinées en code (aucune image à charger).
export const FONT = 'Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif';

export const PALETTE = {
  ink: '#1a0f45',          // contour des textes
  jarTop: '#2b1f78',
  jarBottom: '#110a35',
  pill: 0x150b3d,
  gold: '#ffd23f',
  pink: 0xff4f9a,
  lost: 0xa9a3c9,
  lostText: '#ffc2d6',
  fizz: 0xb8a6ff,
};

// Couleur d'une bulle selon sa taille : froide (vaut peu) → chaude (vaut beaucoup)
const STOPS = [[0, 0x5cf2c2], [0.3, 0x4fb6ff], [0.55, 0x9b6bff], [0.8, 0xff5fa2], [1, 0xffc93c]];
export function bubbleColor(k) {
  for (let i = 1; i < STOPS.length; i++) {
    const [k1, c1] = STOPS[i];
    if (k <= k1) {
      const [k0, c0] = STOPS[i - 1];
      const t = (k - k0) / (k1 - k0);
      const ch = (s) => Math.round(((c0 >> s) & 255) + (((c1 >> s) & 255) - ((c0 >> s) & 255)) * t);
      return (ch(16) << 16) | (ch(8) << 8) | ch(0);
    }
  }
  return STOPS[STOPS.length - 1][1];
}

function canvasTex(scene, key, size, draw) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, size, size);
  draw(tex.getContext(), size);
  tex.refresh();
}

/** Textures blanches teintées ensuite (corps, reflet, anneau, poussière). */
export function makeTextures(scene) {
  canvasTex(scene, 'bubble', 256, (c, s) => {
    const g = c.createRadialGradient(s * 0.38, s * 0.34, s * 0.04, s / 2, s / 2, s / 2);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#e4e4e4');
    g.addColorStop(0.92, '#9a9a9a');
    g.addColorStop(1, '#c8c8c8');
    c.fillStyle = g;
    c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 1, 0, Math.PI * 2); c.fill();
  });
  canvasTex(scene, 'shine', 256, (c, s) => {
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.beginPath(); c.ellipse(s * 0.34, s * 0.27, s * 0.16, s * 0.09, -0.6, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.9)';
    c.beginPath(); c.arc(s * 0.2, s * 0.42, s * 0.035, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = s * 0.03; c.lineCap = 'round';
    c.beginPath(); c.arc(s / 2, s / 2, s * 0.4, 0.15 * Math.PI, 0.45 * Math.PI); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = s * 0.012;
    c.beginPath(); c.arc(s / 2, s / 2, s / 2 - s * 0.012, 0, Math.PI * 2); c.stroke();
  });
  canvasTex(scene, 'ring', 128, (c, s) => {
    c.strokeStyle = '#ffffff'; c.lineWidth = s * 0.06;
    c.beginPath(); c.arc(s / 2, s / 2, s / 2 - s * 0.04, 0, Math.PI * 2); c.stroke();
  });
  canvasTex(scene, 'dot', 32, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, s, s);
  });
}

/** Le bocal (verre + liquide sombre + reflets), redessiné quand l'écran change de taille. */
export function makeJarTexture(scene, w, h, u) {
  const pad = Math.round(8 * u);
  const W = Math.ceil(w + 2 * pad), H = Math.ceil(h + 2 * pad), R = 26 * u;
  if (scene.textures.exists('jar')) scene.textures.remove('jar');
  const tex = scene.textures.createCanvas('jar', W, H);
  const c = tex.getContext();
  const rr = (x, y, ww, hh, r) => { c.beginPath(); c.roundRect(x, y, ww, hh, r); };
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, PALETTE.jarTop); g.addColorStop(1, PALETTE.jarBottom);
  rr(pad / 2, pad / 2, W - pad, H - pad, R); c.fillStyle = g; c.fill();
  c.save(); rr(pad / 2, pad / 2, W - pad, H - pad, R); c.clip();
  c.fillStyle = 'rgba(255,255,255,0.035)'; // rayons de lumière
  for (const x of [0.15, 0.45, 0.7]) {
    c.beginPath(); c.moveTo(W * x, 0); c.lineTo(W * (x + 0.12), 0); c.lineTo(W * (x - 0.1), H); c.lineTo(W * (x - 0.25), H); c.fill();
  }
  c.restore();
  c.lineWidth = 3 * u; c.strokeStyle = 'rgba(255,255,255,0.45)';
  rr(pad / 2, pad / 2, W - pad, H - pad, R); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 6 * u; c.lineCap = 'round'; // reflet du verre
  c.beginPath(); c.moveTo(pad + 10 * u, pad + 34 * u); c.lineTo(pad + 10 * u, pad + Math.min(h * 0.35, 160 * u)); c.stroke();
  tex.refresh();
  return pad;
}
