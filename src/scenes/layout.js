// Place le bocal dans l'écran, en portrait comme en 16:9. Le monde du jeu garde toujours la même taille.
export function computeLayout(w, h, cfg) {
  const hudH = Math.round(Math.min(96, Math.max(64, h * 0.12)));
  const m = Math.round(Math.max(10, Math.min(w, h) * 0.03));
  const availW = w - 2 * m;
  const availH = h - hudH - 2 * m;
  const scale = Math.max(0.1, Math.min(availW / cfg.JAR_W, availH / cfg.JAR_H));
  const jarW = cfg.JAR_W * scale;
  const jarH = cfg.JAR_H * scale;
  const hudY = m + (availH - jarH) / 2; // le score reste collé au-dessus du bocal
  return { w, h, hudH, hudY, scale, jarW, jarH, jarX: (w - jarW) / 2, jarY: hudY + hudH };
}

export const toScreen = (L, x, y) => ({ x: L.jarX + x * L.scale, y: L.jarY + y * L.scale });
export const toWorld = (L, x, y) => ({ x: (x - L.jarX) / L.scale, y: (y - L.jarY) / L.scale });
