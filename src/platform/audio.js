// Sons synthétisés (WebAudio), aucun fichier. La chaîne monte une gamme pentatonique.
const PENTA = [0, 2, 4, 7, 9];
let ctx = null;
let master = null;

/** À appeler dans un geste du joueur (iOS n'autorise le son qu'après un toucher). */
export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}

const noteFreq = (step) => 523.25 * 2 ** ((PENTA[step % 5] + 12 * Math.floor(step / 5)) / 12);

function blip(freq, { type = 'sine', dur = 0.16, vol = 0.35, bend = 1.6, delay = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * bend, t + dur * 0.4);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** « Plip » de bulle récoltée ; `step` = rang dans la chaîne (0, 1, 2…) → note plus aiguë. */
export function popNote(step, size = 0.5) {
  const f = noteFreq(Math.min(step, 14));
  blip(f, { vol: 0.18 + 0.2 * size, bend: 1.5 });
  blip(f * 2, { type: 'triangle', vol: 0.06, dur: 0.1, bend: 1.2 });
}

/** Éclatement raté : bruit sourd et descendant. */
/** Tap dans le vide : petit « tic » discret. */
export function missSound() {
  blip(320, { type: 'sine', vol: 0.06, dur: 0.06, bend: 0.8 });
}

export function accidentSound() {
  blip(180, { type: 'triangle', vol: 0.3, dur: 0.25, bend: 0.4 });
}

/** Accord final d'une grosse chaîne. */
export function chainChord(len) {
  [0, 2, 4].forEach((k, i) => blip(noteFreq(len + k), { vol: 0.12, dur: 0.5, bend: 1, delay: 0.05 * i }));
}
