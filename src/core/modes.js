// Les modes de jeu : chacun change quelques réglages de config.js. Même règle de base partout.
import { CONFIG } from './config.js';

export const MODES = [
  {
    id: 'classique', name: 'Classique',
    desc: '60 secondes pour le plus gros score.',
    cfg: {},
  },
  {
    id: 'sursis', name: 'Sursis',
    desc: 'Chaque récolte rachète du temps.',
    cfg: { TIME_START: 15, TIME_GAIN: 0.03, GAIN_MAX: 6, DRAIN_GROW: 0.012, RAMP: 90, DURATION: Infinity },
  },
  {
    id: 'dix-coups', name: 'Dix coups',
    desc: '10 taps pour le plus gros score.',
    cfg: { TAPS: 10, DURATION: 90 },
  },
];

export const modeById = (id) => MODES.find((m) => m.id === id) || MODES[0];
export const modeConfig = (mode) => ({ ...CONFIG, ...mode.cfg });
