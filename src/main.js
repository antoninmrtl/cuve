// Point d'entrée : crée le jeu Phaser (Phaser est chargé localement par lib/phaser.min.js).
import { PlayScene } from './scenes/PlayScene.js';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#1c1e22',
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  input: { activePointers: 3 },
  banner: false,
  scene: [PlayScene],
});
