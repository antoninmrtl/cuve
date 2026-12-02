// Scores locaux : 10 meilleurs par mode de jeu, + dernier mode choisi. try/catch : en navigation
// privée ou dans l'iframe d'un portail, localStorage peut être refusé ; on garde alors tout en mémoire.
const MAX = 10;
const memory = {};
const keyOf = (mode) => (mode === 'classique' ? 'cuve.scores' : `cuve.scores.${mode}`); // classique garde la clé de la v1

function read(mode) {
  try {
    const list = JSON.parse(localStorage.getItem(keyOf(mode)) || '[]');
    if (Array.isArray(list) && list.length) return list.filter((e) => Number.isFinite(e?.s) && e.s > 0).slice(0, MAX);
    const old = mode === 'classique' ? Number(localStorage.getItem('cuve.record')) || 0 : 0; // record de la toute 1re version
    return old > 0 ? [{ s: old, c: 0, d: '' }] : memory[mode] || [];
  } catch { return memory[mode] || []; }
}

/** Les meilleurs scores d'un mode, du plus haut au plus bas : [{ s: score, c: plus longue chaîne, d: 'AAAA-MM-JJ' }]. */
export const loadScores = (mode) => read(mode);
export const loadBest = (mode) => read(mode)[0]?.s || 0;

/** Ajoute une partie. Renvoie la nouvelle liste et le rang de la partie (1 = record, 0 = hors du top). */
export function addScore(mode, s, c) {
  if (!(s > 0)) return { list: read(mode), rank: 0, id: 0 }; // une partie à 0 point ne compte pas
  const entry = { s, c, d: new Date().toISOString().slice(0, 10), id: Date.now() };
  const list = [...read(mode), entry].sort((a, b) => b.s - a.s).slice(0, MAX);
  memory[mode] = list;
  try { localStorage.setItem(keyOf(mode), JSON.stringify(list)); } catch { /* ignoré */ }
  return { list, rank: list.indexOf(entry) + 1, id: entry.id };
}

let lastMode = 'classique';
export function loadMode() { try { return localStorage.getItem('cuve.mode') || lastMode; } catch { return lastMode; } }
export function saveMode(id) { lastMode = id; try { localStorage.setItem('cuve.mode', id); } catch { /* ignoré */ } }
