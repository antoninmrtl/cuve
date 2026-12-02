// Textes du jeu en français et en anglais. Langue : choix enregistré, sinon celle du navigateur.
const TEXT = {
  fr: {
    play: 'Jouer', again: 'Rejouer', best: 'Meilleurs scores', recent: 'Derniers jours', today: 'Auj.',
    newRecord: 'Nouveau record !', rank: (n) => `${n}e meilleur score`, outOfTop: 'Hors du top 10',
    longest: (n) => `Plus longue chaîne : ${n}`, chainOf: (n) => `chaîne de ${n}`, bigChain: (n) => `Chaîne de ${n}`,
    stamp: (n) => `Chaîne\nde ${n}`, record: (n) => `Record ${n}`, taps: (n) => `${n} coups`,
    lost: 'perdu', lostN: (n) => `perdu ×${n}`, gain: (s) => `+${s.toFixed(1).replace('.', ',')} s`,
    hint: 'Touche les grosses bulles.\nSi deux bulles se touchent, elles sont perdues.',
    streak: (n) => `Série : ${n} jour${n > 1 ? 's' : ''} d'affilée`, streakNone: 'Joue chaque jour pour faire une série.',
    dayBest: 'Meilleur score du jour !', dayYour: (n) => `Ton meilleur aujourd'hui : ${n}`,
    other: 'English', pseudo: 'Ton pseudo',
    modes: {
      classique: ['Classique', '60 secondes pour le plus gros score.'],
      sursis: ['Sursis', 'Chaque récolte rachète du temps.'],
      'dix-coups': ['Dix coups', '10 taps pour le plus gros score.'],
      defi: ['Défi du jour', "La même cuve pour tout le monde aujourd'hui."],
    },
  },
  en: {
    play: 'Play', again: 'Play again', best: 'Best scores', recent: 'Recent days', today: 'Today',
    newRecord: 'New record!', rank: (n) => `${n}${n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'} best score`, outOfTop: 'Not in the top 10',
    longest: (n) => `Longest chain: ${n}`, chainOf: (n) => `chain of ${n}`, bigChain: (n) => `Chain of ${n}`,
    stamp: (n) => `Chain\nof ${n}`, record: (n) => `Best ${n}`, taps: (n) => `${n} taps`,
    lost: 'lost', lostN: (n) => `lost ×${n}`, gain: (s) => `+${s.toFixed(1)} s`,
    hint: 'Tap the big bubbles.\nIf two bubbles touch, they are lost.',
    streak: (n) => `Streak: ${n} day${n > 1 ? 's' : ''} in a row`, streakNone: 'Play every day to build a streak.',
    dayBest: 'Best score of the day!', dayYour: (n) => `Your best today: ${n}`,
    other: 'Français', pseudo: 'Your nickname',
    modes: {
      classique: ['Classic', '60 seconds for the biggest score.'],
      sursis: ['Overtime', 'Every harvest buys back time.'],
      'dix-coups': ['Ten taps', '10 taps for the biggest score.'],
      defi: ['Daily challenge', 'The same tub for everyone today.'],
    },
  },
};

let lang = (() => {
  try { const s = localStorage.getItem('cuve.lang'); if (s === 'fr' || s === 'en') return s; } catch { /* ignoré */ }
  return /^fr\b/i.test(navigator.language || '') ? 'fr' : 'en';
})();

export const getLang = () => lang;
export function setLang(l) {
  lang = l === 'fr' ? 'fr' : 'en';
  document.documentElement.lang = lang;
  try { localStorage.setItem('cuve.lang', lang); } catch { /* ignoré */ }
}
document.documentElement.lang = lang;

/** Texte traduit : t('play'), t('rank', 3)… */
export function t(key, ...args) {
  const v = TEXT[lang][key] ?? TEXT.fr[key];
  return typeof v === 'function' ? v(...args) : v;
}
export const modeName = (m) => TEXT[lang].modes[m.id][0];
export const modeDesc = (m) => TEXT[lang].modes[m.id][1];
export const shortDate = (key) => new Date(key + 'T12:00:00').toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short' });
