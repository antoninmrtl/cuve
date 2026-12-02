# CUVE — brief du prototype 1

QUESTION :   Récolter tôt ou laisser grossir est-il une vraie décision amusante ?
VERBE :      Taper une bulle pour la récolter (elle éclate et emporte ses voisines proches).
JETABLE :    oui. Seules les règles (`src/core/`) pourraient resservir.
TEMPS :      une session de construction, puis 10 parties d'Antonin.

## Règles testées
- Des bulles naissent dans le bocal et gonflent. Plus une bulle est grosse, plus elle vaut (presque rien quand elle est petite).
- Taper une bulle la fait éclater ; l'éclatement emporte les bulles voisines proches (portée = 0,8 × son rayon), qui emportent les leurs : c'est une chaîne.
- Score d'une chaîne = somme des valeurs × 1,6^(nombre de bulles − 1) : exponentiel.
- Si deux bulles se touchent, ou si une bulle atteint sa taille maximale, elle éclate seule, en chaîne aussi, et **ne rapporte rien**. C'est le prix de l'attente.
- Partie de 60 s, les bulles naissent de plus en plus vite.

## Simulation avant le rendu (`node tools/simulate.js`, 200 parties par stratégie)
Joueur simulé limité à un tap toutes les 0,22 s.

| Stratégie | Score moyen | Plus longue chaîne | Bulles perdues |
|---|---|---|---|
| Tout taper tout de suite | 119 | 1 | 0 |
| Taper à mi-taille, une par une | 909 | 3 | 8 |
| Attendre et faire des chaînes (réagit 0,3 s avant le contact) | 3542 | 5,2 | 1 |
| Attendre trop (réagit 0,06 s avant) | 3959 | 5,6 | 12 |
| Ne jamais taper | 0 | 0 | 110 |

Résultat : faire des chaînes rapporte **×30** par rapport à tout taper vite. La règle tient.
Réglages retenus après essais : portée 0,55 → 0,8 et naissances 0,85→0,45 s → 0,7→0,35 s (chaînes moyennes 3,8 → 5,2).
À surveiller : un robot parfait gagne encore en attendant à la dernière seconde (il perd 12 bulles mais fait de plus grosses chaînes). Un humain réagit moins vite : c'est là que la tension devrait se sentir. Si Antonin trouve qu'il n'y a jamais de risque, baisser `R_MAX` ou monter `GROW_MAX`.

## Modes de jeu (ajoutés le 2026-12-02, simulés avec `node tools/simulate.js`)
| Mode | Règle | Tout taper | Chaînes | Écart |
|---|---|---|---|---|
| Classique | 60 s | 119 | 3626 | ×30 |
| Sursis | 15 s au départ, chaque récolte rachète du temps (0,03 s par point, 6 s max), le temps file de plus en plus vite | 21 (meurt en 14 s) | 10950 (tient ~2 min 30) | ×521 |
| Dix coups | 10 taps seulement (90 s max) | 10 | 556 | ×56 |

## Signaux
GARDER SI :
- sans explication, Antonin comprend en moins de 30 s qu'il vaut mieux attendre ;
- il hésite vraiment (« encore un peu… ») et rate parfois une chaîne par gourmandise ;
- il relance une partie sans qu'on le lui demande, pour battre son record.
JETER SI :
- la meilleure façon de jouer est évidente (toujours attendre au maximum, ou taper au hasard) ;
- l'écran est illisible quand le bocal est plein (on ne voit pas quelles bulles vont se toucher) ;
- ça ne devient amusant qu'une fois qu'on a expliqué la règle.
RÉGLER SI : une seule valeur gêne (trop rapide, chaînes trop courtes) → changer une ligne de `src/core/config.js`.

## Résultat
RÉSULTAT : 2026-12-02 GARDER. De vrais joueurs (amis d'Antonin, sans explication, v0.15) comprennent le jeu. Avant : 3 testeurs IA naïfs à 6/10, corrigés (tuto, aide, tap plus large, noms de modes). Suite : prototype 2 (PHARE) en semaine 2, CUVE revient en semaine 5 pour la soumission CrazyGames.

## Vérifications faites (2026-12-02)
- Partie complète pilotée par script dans l'aperçu : démarrage, récolte (+13), éclatements seuls, fin à 60 s, record, rejouer. Aucune erreur console, aucune requête hors du jeu.
- Mise en page vérifiée à 320×640, 390×844 et 1280×720 : rien ne sort de l'écran.
- Smoke test Playwright non lancé : Playwright n'est pas installé dans ce projet.

## Plus tard : classement des meilleurs joueurs (demandé par Antonin le 2026-12-02)
- Le tableau actuel est local (par appareil). Un classement entre joueurs demande un service en ligne.
- Piste 1, la plus simple : les classements de CrazyGames (SDK `leaderboard`, envoi depuis le jeu ; une seule table par jeu, réservé aux jeux qu'ils invitent). Docs : https://docs.crazygames.com/sdk/leaderboards/
- Piste 2 : le futur serveur d'Antonin (anti-triche à prévoir : vérifier les scores côté serveur). Interdit tant que le jeu est en test sur les portails (aucune requête externe).
- Prévoir une table par mode, ou seulement Classique si le portail n'en autorise qu'une.

## Bulles spéciales et autres ajouts (2026-12-02)
- Oursin rouge « − » (ex-savon dur) : ne gonfle pas, bloque les chaînes, fait éclater les bulles qui le touchent ; le toucher le retire mais coûte 15 points.
- Étoile jaune « ×2 » : offerte seulement après une chaîne de 5+, à l'endroit de la chaîne ; une chaîne qui la contient vaut double ; part au bout de 7 s ou si une bulle la touche.
- Simulation (60 parties) : Classique 18 contre 3375, Sursis 10 contre 8312, Dix coups 6 contre 526. Les chaînes gagnent toujours nettement.
- Aussi : défi du jour (même cuve pour tous, série de jours), cachet + ralenti pour les chaînes de 6+, traduction FR/EN, pseudo enregistré avec les scores.
