// Place le bocal dans l'écran, en portrait comme en 16:9. Calcul en px CSS puis converti en px réels (u).
import { DPR } from '../platform/screen.js';

export function computeLayout(w, h, cfg) {
  const u = DPR;
  const cw = w / u, ch = h / u;
  const hudH = Math.round(Math.min(92, Math.max(70, ch * 0.11)));
  const m = Math.round(Math.max(12, Math.min(cw, ch) * 0.035));
  const availW = cw - 2 * m;
  const availH = ch - hudH - 2 * m;
  const scale = Math.max(0.1, Math.min(availW / cfg.JAR_W, availH / cfg.JAR_H));
  const jarW = cfg.JAR_W * scale, jarH = cfg.JAR_H * scale;
  const hudY = m + (availH - jarH) / 2; // le HUD reste collé au-dessus du bocal
  return {
    u, w, h,
    hudH: hudH * u, hudY: hudY * u, scale: scale * u,
    jarW: jarW * u, jarH: jarH * u, jarX: ((cw - jarW) / 2) * u, jarY: (hudY + hudH) * u,
  };
}

export const toScreen = (L, x, y) => ({ x: L.jarX + x * L.scale, y: L.jarY + y * L.scale });
export const toWorld = (L, x, y) => ({ x: (x - L.jarX) / L.scale, y: (y - L.jarY) / L.scale });
