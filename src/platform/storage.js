// Record local. try/catch : en navigation privée ou dans une iframe de portail, localStorage peut être refusé.
const KEY = 'cuve.record';
let memory = 0;

export function loadBest() {
  try { return Number(localStorage.getItem(KEY)) || memory; } catch { return memory; }
}

export function saveBest(score) {
  memory = Math.max(memory, score);
  try { localStorage.setItem(KEY, String(memory)); } catch { /* ignoré */ }
}
