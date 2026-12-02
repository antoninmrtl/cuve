// Point d'entrée : attend la police Bricolage Grotesque (locale), puis crée le jeu Phaser (chargé par lib/phaser.min.js).
import { PlayScene } from './scenes/PlayScene.js';
import { DPR } from './platform/screen.js';

const parent = document.getElementById('game');
const size = () => [Math.round(parent.clientWidth * DPR), Math.round(parent.clientHeight * DPR)];

async function boot() {
  try { await Promise.all([document.fonts.load('800 20px "Bricolage Grotesque"'), document.fonts.load('500 20px "Bricolage Grotesque"')]); } catch { /* police de secours */ }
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
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => { const [nw, nh] = size(); game.scale.resize(nw, nh); game.scale.setZoom(1 / DPR); });
  });
}
boot();
