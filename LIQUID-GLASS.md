# Moteur Liquid Glass — Mon Compteur de Buts

Documentation technique du système visuel de l'appli.

## Technologies

- **Ce que c'est :** une appli web en un seul fichier (HTML, CSS et JavaScript, sans framework : pas de React, pas de SwiftUI). Le code source est découpé dans `app/` puis assemblé par `build.sh`.
- **Rendu :** CSS `backdrop-filter` et filtres SVG (`feImage` + `feDisplacementMap`), un canvas 2D pour le fond vivant et les cartes de déformation, et la Web Animations API pour les ressorts.
- **Bibliothèques :** aucune pour le visuel.
- **Pourquoi pas les API Apple :** SwiftUI `.glassEffect()` et Metal n'existent que dans les applis natives iOS. Ils ne sont pas utilisables dans une page web, donc tout est reproduit avec les outils du navigateur.

## Les modules

| Partie du moteur | Fichier | Rôle |
|---|---|---|
| Matériau (4 couches) | `1-head.html` (`.lg`, `.lg3`) | Flou + saturation (transmission), teinte, liseré conique qui suit la lumière (`::before`), reflets (`::after`), ombres sur deux couches |
| Jetons centraux | `1-head.html` (`:root`, niveaux 1 / 2 / float / 3), `1f-moteur.html` (mouvement) | Toutes les surfaces lisent `--lg-*` ; les multiplicateurs `--lg-k-alpha`, `--lg-k-edge` et `--lg-k-shadow` dépendent du thème et des réglages |
| Transparence adaptative | `5b-lg.js` (`LG`) | Regarde ce qu'il y a derrière chaque verre et ajuste la teinte, l'opacité et la luminosité pour garder le texte lisible |
| Lumière | `5b-lg.js` | Direction de lumière qui dérive doucement et suit le doigt ou la souris ; reflet spéculaire sous le doigt |
| Réfraction optique | `32-refraction.js` (`Refraction`) | Une carte de déformation par taille de surface (distance au bord d'un rectangle arrondi), injectée dans `backdrop-filter: url(#…)` ; aberration chromatique (rouge / vert / bleu) sur la barre d'onglets |
| Ressort / mouvement | `5a-ressort.js`, `33-moteur-verre.js` (`MoteurVerre.ressort`) | Ressort masse-raideur-amortissement simulé image par image → images clés linéaires |
| Morphing | `33-moteur-verre.js` | Une fenêtre naît du bouton qui l'ouvre (clip-path animé au ressort) et y retourne en se fermant ; la capsule des onglets glisse, s'étire et laisse une traînée de gouttes |
| Interactions | `5b-lg.js`, `33-moteur-verre.js` | Appui (le bouton se contracte et s'éclaire), survol, focus clavier ; on peut tirer une fenêtre vers le bas pour la fermer (élan + retour au ressort) |
| Navigation | `5b-lg.js` (`Capsule`), `7-views.js`, `33-moteur-verre.js` | Barre flottante, capsule à ressort, transitions de pages orientées, barre plus discrète quand on descend dans la page |
| Niveaux de qualité | `5c-liquide.js` (`NiveauVerre`) | 1 complet, 2 allégé, 3 simple ; choisi automatiquement selon l'appareil (sonde de fluidité au démarrage) |
| Thème | `5c-liquide.js` (`Theme`), `33-moteur-verre.js` | Clair ou sombre, automatique ; révélation circulaire depuis le doigt (View Transitions) ou fondu |
| Icônes | `31-icones.js` | Une centaine d'icônes SVG dessinées qui remplacent les émojis |

## Les composants

Tous partagent le même matériau.

| Composant | Classe dans l'appli |
|---|---|
| Carte, panneau | `.carte.lg` |
| Bouton | `.btn.lg` |
| Petit bouton | `.mini` |
| Barre d'onglets | `.onglets` |
| Contrôle segmenté | `.segment` (capsule à ressort) |
| Fenêtre du bas / dialogue | `feuille()` |
| Dialogue critique | `feuille(…, {critique})` |
| Notification | `toast()` |
| Badge, pastille | `.puce`, `.chip` |
| Interrupteur | `label.coche > input[type=checkbox]` |
| Curseur | `input.verre-curseur` |
| Champ de saisie | `.champ` |
| Bouton flottant | `.fab` |

## Un seul endroit pour tout régler

Profil › Réglages :

- **Style de l'appli :** Liquid Glass ou Pro.
- **Matériau du verre :** opacité, reflets, réfraction, et animations complètes ou douces.
- **Effets visuels :** automatique, complet, allégé ou simple.
- **Couleur et thème.**

Dans le code, ça passe par `MoteurVerre.regler(clé, valeur)` et `Refraction.reglerForce(f)`.

## Accessibilité

- **Animations réduites** (`prefers-reduced-motion`) : pas de morphing, pas de ressort, la barre ne rapetisse pas.
- **Transparence réduite** (`prefers-reduced-transparency`) : verre opaque, sans flou ni réfraction.
- **Contraste élevé** (`prefers-contrast: more`) : verre plus dense.
- **Clavier et lecteur d'écran :** focus visible, touche Échap pour fermer les fenêtres, rôles ARIA sur les fenêtres et les groupes de choix.
- **Zones tactiles :** au moins 34 à 44 px.

## Limites connues

1. **Pas de réfraction sur iPhone, iPad ni Mac Safari.** WebKit ignore `url()` dans `backdrop-filter`. Le verre y est flouté avec ses reflets, son liseré et ses ombres, mais le fond ne se tord pas. La réfraction marche sur Chrome et Edge (ordinateur et Android).
2. **Ce n'est pas le moteur d'Apple.** Le moteur propriétaire d'Apple (Metal) n'est pas reproductible dans une page web : ce système en est une approximation.
3. **Retour haptique :** les vibrations marchent seulement sur Android. Safari ne les permet pas.
4. **Révélation circulaire du thème :** elle demande l'API View Transitions (Chrome, Safari 18 et plus récents). Sinon, le changement de thème se fait en fondu.
5. **Barre qui se réduit :** la carte de réfraction n'est pas recalculée pendant la réduction (l'écart est de 10 %, invisible en pratique).

## Tests

Les tests Playwright couvrent :

- le parcours joueur et coach ;
- les captures ;
- les tirs au but ;
- les objectifs ;
- les convocations ;
- le style Pro ;
- la réfraction ;
- le moteur : morphing, geste pour fermer, barre compacte, réglages du matériau, thème animé, en mobile sombre, mobile clair et ordinateur.
