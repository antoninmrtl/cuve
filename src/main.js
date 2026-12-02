// Point d'entrée : attend les polices locales, puis crée le jeu Phaser (chargé par lib/phaser.min.js).
import { PlayScene } from './scenes/PlayScene.js';
import { DPR } from './platform/screen.js';

const parent = document.getElementById('game');
const size = () => [Math.round(parent.clientWidth * DPR), Math.round(parent.clientHeight * DPR)];

async function boot() {
  try { await Promise.all([document.fonts.load('20px "Bagel Fat One"'), document.fonts.load('500 20px "Baloo 2"')]); } catch { /* police de secours */ }
  const [w, h] = size();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    transparent: true,
    scale: { mode: Phaser.Scale.NONE, width: w, height: h, zoom: 1 / DPR },
    input: { activePointers: 3 },
    banner: false,
    scene: [PlayScene],
  });
  let pending = 0;
  window.addEventListener('resize', () => {
    // Pendant la saisie du pseudo, le clavier de l'iPhone change la hauteur de l'écran :
    // on ignore ce changement (sinon la carte et le champ « s'envolent »). Un resize est relancé à la fin.
    if (document.activeElement?.id === 'pseudo') return;
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => { const [nw, nh] = size(); game.scale.resize(nw, nh); game.scale.setZoom(1 / DPR); });
  });
}
boot();

// Service worker (sw.js) : seulement sur le site d'Antonin, pour voir les mises à jour tout de suite.
// Jamais sur les portails (CrazyGames, Poki) ni en local.
if ('serviceWorker' in navigator && /(^|\.)(github\.io|amartel\.website)$/.test(location.hostname)) {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { /* pas grave */ });
}
