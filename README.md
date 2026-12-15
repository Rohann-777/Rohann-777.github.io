# Portfolio de RAKOTOJAONA Tsiaronomena Rohann

Page web unique qui présente mon parcours, mes projets et mes compétences.
Construite en HTML, CSS et un peu de JavaScript, sans framework ni outil de build.

## Le concept : « la pile »

Une application de gestion se lit en trois couches : **Interface**, **Logique**, **Données**
(« de la base de données à l'interface »). Toute la page suit ce découpage :

- l'accueil montre PharmaGest éclaté en trois plaques 3D, avec des données (points bleus) qui circulent ;
- chaque projet est décrit par ses trois couches ;
- les compétences sont rangées par couche.

Couleurs : noir et blanc purs, le bleu est réservé à ce qui « vit » (données qui circulent,
liens, action principale, ce qui est en cours).

Police : **Inter** (libre, licence OFL), la police des titres du site Odoo.
Une seule police partout : titres en semi-gras (600) avec un interlettrage resserré, texte en normal (400).

## Voir le site en local

Double-cliquer sur `index.html` : la page s'ouvre dans le navigateur.

## Organisation des fichiers

```
index.html                  toute la page (accueil, projets, compétences, parcours, contact)
assets/css/styles.css       styles ; couleurs et tailles réglables en haut du fichier (:root)
assets/js/main.js           thème, menu, nom géant, visionneuse, bouton « Copier »,
                            animations des compétences et du parcours, galerie des projets
assets/js/scene3d.js        scène 3D de l'accueil
assets/js/vendor/           Three.js 0.149.0 (licence MIT, fichier LICENSE-three.txt)
assets/fonts/               Inter (licence OFL, fichier LICENSE-inter.txt)
assets/img/favicon.svg      icône de l'onglet
assets/img/pharmagest/      captures d'écran de PharmaGest (format WebP)
assets/img/zaitra/          captures d'écran de Zaitra (format WebP)
assets/img/garero/          captures d'écran de Garer'o (format WebP)
assets/img/tsenantsika/     captures d'écran de TSENAN'TSIKA (format WebP)
assets/cv/                  CV téléchargeable
```

## Mettre à jour le contenu

### Ajouter un projet
Dans `index.html`, section Projets, copier un bloc `<article class="panneau">...</article>`
de la galerie (`<div class="defile__piste">`), le coller à la suite, puis changer le titre,
le résumé et les trois couches (`<dl class="couches-projet">`).
- Donner un `id` unique au titre (`titre-...`) et le reprendre dans `aria-labelledby`.
- Mettre le nom court du projet dans `data-nom` : il sert à la barre de progression de la galerie.
- Mettre à jour le numéro du panneau (`panneau__numero`), le total (`defile__total`)
  et le nombre de projets annoncé dans l'introduction de la section.
- Le bloc `<details class="projet__detail">` (« Voir les fonctions ») est facultatif ;
  sur grand écran, son contenu s'ouvre dans un panneau latéral.

### Galerie horizontale
Sur un écran assez grand (au moins 1024 × 576 px), les projets défilent de gauche à droite
pendant que l'on fait défiler la page. Sur mobile, sur un petit écran ou avec le réglage
« réduire les animations », ils s'affichent simplement les uns sous les autres.

### Remplacer le CV
Remplacer `assets/cv/CV-RAKOTOJAONA-Tsiaronomena-Rohann.pdf` par la nouvelle version, en gardant le même nom.
Mettre à jour le poids indiqué dans la section Parcours (« PDF, 80 Ko »).

### Scène 3D de l'accueil
Elle est dessinée par `assets/js/scene3d.js`. Le contenu des plaques (tables, règles, cartes du
tableau de bord) est défini en haut du fichier, dans les constantes `TABLES`, `REGLES` et `CARTES`.
- Ses couleurs viennent des variables CSS (`--fond`, `--texte`, `--texte-doux`, `--bleu`).
- Sans WebGL, une version simplifiée en CSS (trois plaques) s'affiche à la place.
- Avec le réglage « réduire les animations » du système, la pile s'affiche ouverte et immobile.

### Changer les couleurs
Dans `assets/css/styles.css`, deux blocs de variables :
- thème sombre (noir) : `:root[data-theme="dark"]` ;
- thème clair (blanc) : `:root[data-theme="light"]`.

Le bleu (`--bleu`, et `--bleu-vif` au survol) est la seule couleur. Garder un contraste suffisant
entre le texte et le fond (au moins 4,5:1).

### Thème clair / sombre
Le site s'ouvre en mode sombre. Le bouton soleil/lune de l'en-tête bascule de l'un à l'autre,
et le choix du visiteur est mémorisé dans son navigateur.

### Icônes
Les icônes (style Lucide, licence ISC) sont regroupées au début de `index.html`, dans la balise
`<svg class="sprite">`. Pour en utiliser une : `<svg class="icone"><use href="#i-mail"/></svg>`.

Les logos des compétences viennent de [Simple Icons](https://simpleicons.org) (licence CC0) ; leurs
symboles commencent par `t-` (par exemple `#t-python`). Pour ajouter une compétence :
1. Copier le tracé (`<path d="…">`) du logo depuis simpleicons.org dans un nouveau
   `<symbol id="t-nom" viewBox="0 0 24 24">` de la bibliothèque d'icônes.
2. Ajouter une tuile dans la bonne rangée de la section Compétences :
   `<li class="techno"><span class="techno__logo" aria-hidden="true"><svg class="techno__icone"><use href="#t-nom"/></svg></span><span class="techno__nom">Nom</span></li>`

Les marques citées appartiennent à leurs propriétaires ; leurs logos servent seulement à identifier les technologies.

## Mise en ligne avec GitHub Pages

1. Créer un dépôt public sur GitHub (par exemple `Rohann-777.github.io` pour avoir l'adresse
   https://rohann-777.github.io).
2. Y envoyer `index.html`, `assets/` et ce `README.md`.
3. Dans le dépôt : Settings > Pages > Source : « Deploy from a branch », branche `main`, dossier `/ (root)`.

Ne pas envoyer les fichiers qui ne servent pas au site : PDF et PNG déposés à la racine
et dossier `.claude/`. Le fichier `.gitignore` les exclut déjà automatiquement.
