// Tableau des scores local (10 meilleurs). try/catch : en navigation privée ou dans l'iframe
// d'un portail, localStorage peut être refusé ; on garde alors les scores en mémoire.
const KEY = 'cuve.scores';
const OLD_KEY = 'cuve.record';
const MAX = 10;
let memory = [];

function read() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (Array.isArray(list) && list.length) return list.filter((e) => Number.isFinite(e?.s)).slice(0, MAX);
    const old = Number(localStorage.getItem(OLD_KEY)) || 0; // ancien record de la v1
    return old > 0 ? [{ s: old, c: 0, d: '' }] : memory;
  } catch { return memory; }
}

/** Les meilleurs scores, du plus haut au plus bas : [{ s: score, c: plus longue chaîne, d: 'AAAA-MM-JJ' }]. */
export const loadScores = () => read();
export const loadBest = () => read()[0]?.s || 0;

/** Ajoute une partie. Renvoie la nouvelle liste et le rang de la partie (1 = record, 0 = hors du top). */
export function addScore(s, c) {
  const entry = { s, c, d: new Date().toISOString().slice(0, 10), id: Date.now() };
  const list = [...read(), entry].sort((a, b) => b.s - a.s).slice(0, MAX);
  memory = list;
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* ignoré */ }
  return { list, rank: list.indexOf(entry) + 1, id: entry.id };
}
