# CUVE — direction artistique

Méthode : skill `frontend-design` (Anthropic) + règles « Refuse » d'Impeccable (pbakaus).

## Le monde
Une affiche imprimée en risographie pour une lessive de lavoir des années 60. La cuve est un bac en zinc posé devant un mur de carreaux blancs ; les bulles sont de la mousse de savon imprimée à l'encre.
Jeu de jour, sur téléphone ou PC : fond clair (papier), pas de mode nuit par défaut.

## Palette (encres riso + papier)
| Nom | Hex | Rôle |
|---|---|---|
| Papier carrelage | #E4ECEE | fond, carreaux |
| Joint | #C3D3D8 | lignes du carrelage |
| Encre nuit | #1F3B73 | textes, contours, zinc |
| Bleu riso | #0078BF | petites bulles (valent peu) |
| Sarcelle | #00A19A | bulles moyennes |
| Jaune riso | #FFD400 | grosses bulles |
| Rose fluo | #FF48B0 | bulles mûres, bouton, l'accent |
| Eau | #BFDDEA | intérieur de la cuve |

## Typo
Bagel Fat One (grasse, rétro, choisie par Antonin) pour les chiffres et titres ; Baloo 2 (500) pour les phrases. Auto-hébergées (OFL). Casse normale, pas de capitales d'étiquette.

## Mise en page
```
 1240            53
 Record 761
 ───────────────────   (barre de temps, encre nuit, angles droits)
┌─────────────────────┐
│  cuve en zinc       │
│   ○   ◉     ○       │
│        ◉            │
└─────────────────────┘
```
Score à gauche, temps à droite, posés directement sur le carrelage (pas de pastilles). Cartes titre/fin = étiquette de lessive en papier, angles droits, légèrement inclinée.

## Principes
1. Le seul effet « fort » : le **décalage d'impression** riso (le contour d'encre nuit décalé de 2 px par rapport à la couleur). Il est sur les bulles, le titre et le bouton. Tout le reste est calme et plat.
2. Aucun dégradé, aucun verre, aucune lueur : aplats d'encre, trame de points pour l'ombre, grain de papier.
3. Le danger se voit par la forme (anneau en pointillés qui tourne + tremblement), pas seulement par la couleur.

## Revue contre les clichés (ce qui a été retiré de la v1)
- Dégradé violet/rose plein écran → carrelage de lavoir clair.
- Bulles « brillantes » en dégradé radial (effet verre) → aplats d'encre + trame.
- Texte en dégradé pour le titre (interdit par Impeccable) → double impression nuit + rose.
- Pastilles arrondies semi-transparentes partout → texte posé sur le fond, barre droite.
- Inter (police par défaut) → Bagel Fat One + Baloo 2 (Bricolage Grotesque essayée puis refusée).
- « CHAÎNE ×5 » en capitales → « Chaîne de 5 ».
