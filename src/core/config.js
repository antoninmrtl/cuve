// Toutes les valeurs de réglage du jeu. Un réglage = une ligne à changer.
export const CONFIG = {
  DURATION: 60,          // durée d'une partie (s)
  JAR_W: 300,            // bocal, en unités du monde (indépendant de l'écran)
  JAR_H: 400,
  R0: 8,                 // rayon d'une bulle qui naît
  R_MAX: 40,             // rayon où la bulle éclate seule
  GROW_MIN: 4.5,         // vitesse de gonflement (unités/s), tirée au hasard
  GROW_MAX: 7.5,
  SPAWN_START: 0.7,      // secondes entre deux naissances au début…
  SPAWN_END: 0.35,       // …et à la fin de la partie
  SPAWN_GAP: 16,         // espace libre minimal autour d'une nouvelle bulle
  VALUE_K: 30,           // valeur = 1 + VALUE_K * (taille 0..1)^2
  CHAIN_MULT: 1.6,       // score de chaîne = somme * CHAIN_MULT^(n-1)
  REACH_K: 0.8,          // une bulle qui éclate touche ses voisines à moins de REACH_K * son rayon
  TAP_PAD: 10,
  HARD_CHANCE: 0.08,     // savon dur : chance qu'une naissance soit un pain de savon…
  HARD_MAX: 2,           // …avec au plus 2 dans la cuve
  HARD_R: 15,            // taille fixe du savon (il ne gonfle pas)           // marge de tolérance du doigt autour d'une bulle
};
