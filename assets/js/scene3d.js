// =====================================================================
// Scène 3D de l'accueil (Three.js) : « la pile ».
//
// PharmaGest est éclaté en trois plaques superposées :
//   - Interface : le tableau de bord (cartes d'alerte, graphique des ventes) ;
//   - Logique   : les règles métier (rôles, FEFO, stock jamais négatif, transaction atomique) ;
//   - Données   : le modèle relationnel (tables medicament, lot, vente).
// Des points bleus (les données) circulent d'une couche à l'autre ; chaque
// élément traversé s'allume brièvement en bleu.
// Le contenu des plaques est une illustration inspirée du projet, pas une copie de son code.
//
// Principes :
// - Three.js n'est chargé que si le navigateur sait afficher de la 3D (WebGL).
// - Les couleurs viennent des variables CSS : la scène suit le thème clair/sombre.
// - L'animation s'arrête quand l'accueil n'est plus visible ou que l'onglet est caché.
// - Si l'utilisateur réduit les animations, la pile est affichée ouverte et immobile.
// =====================================================================

(function () {
  "use strict";

  const conteneur = document.querySelector(".scene-3d");
  if (!conteneur) return;
  const cadre = conteneur.querySelector(".scene-3d__cadre");
  const toile = conteneur.querySelector(".scene-3d__toile");
  if (!cadre || !toile) return;

  // Le navigateur sait-il afficher de la 3D ?
  function webglDisponible() {
    try {
      const essai = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (essai.getContext("webgl2") || essai.getContext("webgl")));
    } catch (e) {
      return false;
    }
  }
  if (!webglDisponible()) return; // la version CSS de secours reste affichée

  // Chargement de Three.js à la demande (fichier local, environ 150 Ko compressé)
  const script = document.createElement("script");
  script.src = "assets/js/vendor/three.min.js";
  script.onload = () => attendrePolice().then(demarrer);
  document.head.appendChild(script);

  // Le texte des plaques utilise la police Inter : on l'attend (1,5 s au maximum)
  function attendrePolice() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const chargement = Promise.all([
      document.fonts.load('600 40px "Inter"'),
      document.fonts.load('400 30px "Inter"'),
    ]).catch(() => {});
    const delai = new Promise((resoudre) => setTimeout(resoudre, 1500));
    return Promise.race([chargement, delai]);
  }

  function demarrer() {
    const THREE = window.THREE;
    if (!THREE) return;

    const racine = document.documentElement;
    const mouvementReduit = window.matchMedia("(prefers-reduced-motion: reduce)");

    // ---------------------------------------------------------------
    // 1. Dimensions (en unités 3D)
    // ---------------------------------------------------------------
    const L = 4.8;      // largeur d'une plaque (axe x)
    const P = 3.0;      // profondeur d'une plaque (axe z ; z négatif = vers le fond)
    const PX = 300;     // pixels de texture par unité : assez pour un texte net
    const ECART = 1.3;  // espace vertical entre deux plaques quand la pile est ouverte

    // De haut en bas, comme on lit une application : de l'écran vers la base
    const COUCHES = [
      { cle: "interface", nom: "Interface", sous: "Ce que voit l'utilisateur", y: ECART },
      { cle: "logique", nom: "Logique", sous: "Les règles métier", y: 0 },
      { cle: "donnees", nom: "Données", sous: "Le modèle relationnel", y: -ECART },
    ];
    // Ordre de bas en haut, utilisé pour les trajets des données
    const NIVEAUX = ["donnees", "logique", "interface"];

    // ---------------------------------------------------------------
    // 2. Contenu des plaques (coordonnées en unités : x de -2,4 à 2,4 ; z de -1,5 à 1,5)
    // ---------------------------------------------------------------
    const ENTETE = 0.34;   // hauteur de l'en-tête d'une table
    const LIGNE = 0.27;    // hauteur d'une ligne de champ
    const TABLES = [
      { id: "medicament", x: -2.22, z: -0.62, l: 1.32, champs: ["id", "nom", "prix_vente", "seuil_alerte"] },
      { id: "lot", x: -0.66, z: -0.62, l: 1.32, champs: ["id", "medicament_id", "quantite", "date_peremption"] },
      { id: "vente", x: 0.9, z: -0.62, l: 1.32, champs: ["id", "lot_id", "quantite", "date"] },
    ];

    const REGLE_L = 2.05;
    const REGLE_P = 0.62;
    const REGLES = [
      { id: "roles", texte: "Rôles et permissions", x: -2.2, z: -0.62 },
      { id: "fefo", texte: "Règle FEFO", x: 0.15, z: -0.62 },
      { id: "stock", texte: "Stock jamais négatif", x: -2.2, z: 0.42 },
      { id: "atomique", texte: "Transaction atomique", x: 0.15, z: 0.42 },
    ];

    // Cartes du tableau de bord : une jauge remplace les chiffres (les vraies valeurs ne sont pas montrées)
    const CARTES = [
      { id: "ventes", texte: "Ventes du jour", valeur: 0.72 },
      { id: "seuil", texte: "Sous le seuil", valeur: 0.3 },
      { id: "perimes", texte: "Lots périmés", valeur: 0.12 },
      { id: "peremption", texte: "Péremption < 30 j", valeur: 0.45 },
    ].map((carte, i) => Object.assign(carte, { x: -2.2 + i * 1.13, z: -0.92, l: 1.01, p: 0.66 }));

    const GRAPHIQUE = {
      id: "graphique", x: -2.2, z: -0.06, l: 4.4, p: 1.32,
      barres: [0.38, 0.52, 0.44, 0.7, 0.58, 0.82, 0.64, 0.76, 0.5, 0.9, 0.72, 0.96],
    };

    // Zones « actives » de chaque plaque : elles s'allument quand une donnée les traverse
    const ZONES = { donnees: {}, logique: {}, interface: {} };
    TABLES.forEach((t) => { ZONES.donnees[t.id] = { x: t.x, z: t.z, l: t.l, p: ENTETE + t.champs.length * LIGNE }; });
    REGLES.forEach((r) => { ZONES.logique[r.id] = { x: r.x, z: r.z, l: REGLE_L, p: REGLE_P }; });
    CARTES.forEach((c) => { ZONES.interface[c.id] = { x: c.x, z: c.z, l: c.l, p: c.p }; });
    ZONES.interface.graphique = { x: GRAPHIQUE.x, z: GRAPHIQUE.z, l: GRAPHIQUE.l, p: GRAPHIQUE.p };

    // Trajets des données : une table → une règle → un élément de l'écran
    const CHEMINS = [
      ["medicament", "stock", "seuil"],
      ["lot", "fefo", "peremption"],
      ["lot", "stock", "perimes"],
      ["vente", "atomique", "graphique"],
      ["vente", "roles", "ventes"],
    ];

    // ---------------------------------------------------------------
    // 3. Couleurs lues dans le CSS (elles changent avec le thème)
    // ---------------------------------------------------------------
    let couleurs;
    function lireCouleurs() {
      const style = getComputedStyle(racine);
      const lire = (nom, defaut) => style.getPropertyValue(nom).trim() || defaut;
      const fond = new THREE.Color(lire("--fond", "#000000"));
      const texte = new THREE.Color(lire("--texte", "#f5f5f5"));
      // Gris intermédiaires obtenus en mélangeant le fond et le texte
      const gris = (part) => fond.clone().lerp(texte, part);
      couleurs = {
        fond,
        texte,
        doux: new THREE.Color(lire("--texte-doux", "#a3a3a3")),
        bleu: new THREE.Color(lire("--bleu", "#4d8dff")),
        trait: gris(0.42),       // contours des plaques et des éléments
        traitFin: gris(0.2),     // fond des jauges
        connecteur: gris(0.34),  // pointillés entre les couches
      };
    }
    const enCss = (couleur) => `#${couleur.getHexString()}`;

    // ---------------------------------------------------------------
    // 4. Dessin du contenu des plaques (canvas 2D, puis plaqué en texture)
    // ---------------------------------------------------------------
    const versPx = (x) => (x + L / 2) * PX;   // unité 3D → pixel horizontal
    const versPy = (z) => (z + P / 2) * PX;   // unité 3D → pixel vertical
    const police = (graisse, taille) => `${graisse} ${taille}px "Inter", "Segoe UI", Arial, sans-serif`;

    function rectangleArrondi(ctx, x, y, l, h, r) {
      const rayon = Math.min(r, l / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rayon, y);
      ctx.arcTo(x + l, y, x + l, y + h, rayon);
      ctx.arcTo(x + l, y + h, x, y + h, rayon);
      ctx.arcTo(x, y + h, x, y, rayon);
      ctx.arcTo(x, y, x + l, y, rayon);
      ctx.closePath();
    }

    // Un cadre plein (couleur du fond) avec un contour : tables, règles, cartes
    function cadreElement(ctx, x, y, l, h, r) {
      rectangleArrondi(ctx, x, y, l, h, r);
      ctx.fillStyle = enCss(couleurs.fond);
      ctx.fill();
      ctx.strokeStyle = enCss(couleurs.trait);
      ctx.stroke();
    }

    function fleche(ctx, x1, y1, x2, y2) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const pointe = 14;
      ctx.moveTo(x2 - pointe * Math.cos(angle - 0.5), y2 - pointe * Math.sin(angle - 0.5));
      ctx.lineTo(x2, y2);
      ctx.lineTo(x2 - pointe * Math.cos(angle + 0.5), y2 - pointe * Math.sin(angle + 0.5));
      ctx.stroke();
    }

    function dessinerPlaque(ctx, couche) {
      const W = L * PX;
      const H = P * PX;
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 2.5;
      ctx.textBaseline = "alphabetic";

      // Fond de la plaque, légèrement transparent : on devine les couches du dessous
      rectangleArrondi(ctx, 3, 3, W - 6, H - 6, 28);
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = enCss(couleurs.fond);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 3;
      ctx.strokeStyle = enCss(couleurs.trait);
      ctx.stroke();
      ctx.lineWidth = 2.5;

      // Nom de la couche et ce qu'elle représente
      ctx.fillStyle = enCss(couleurs.texte);
      ctx.font = police(600, 46);
      ctx.fillText(couche.nom, 60, 92);
      ctx.fillStyle = enCss(couleurs.doux);
      ctx.font = police(400, 30);
      ctx.fillText(couche.sous, 60, 136);

      if (couche.cle === "donnees") dessinerDonnees(ctx);
      else if (couche.cle === "logique") dessinerLogique(ctx);
      else dessinerInterface(ctx);
    }

    // Plaque Données : trois tables reliées par leurs clés étrangères
    function dessinerDonnees(ctx) {
      relation(ctx, TABLES[0], 0, TABLES[1], 1); // medicament.id → lot.medicament_id
      relation(ctx, TABLES[1], 0, TABLES[2], 1); // lot.id → vente.lot_id

      TABLES.forEach((t) => {
        const x = versPx(t.x);
        const y = versPy(t.z);
        const l = t.l * PX;
        const h = (ENTETE + t.champs.length * LIGNE) * PX;
        cadreElement(ctx, x, y, l, h, 14);

        // Trait sous le nom de la table
        ctx.beginPath();
        ctx.moveTo(x, y + ENTETE * PX);
        ctx.lineTo(x + l, y + ENTETE * PX);
        ctx.stroke();

        ctx.fillStyle = enCss(couleurs.texte);
        ctx.font = police(600, 34);
        ctx.fillText(t.id, x + 24, y + ENTETE * PX - 32);

        ctx.font = police(400, 28);
        t.champs.forEach((champ, i) => {
          // La clé primaire (id) est plus contrastée que les autres champs
          ctx.fillStyle = enCss(i === 0 ? couleurs.texte : couleurs.doux);
          ctx.fillText(champ, x + 24, y + (ENTETE + (i + 1) * LIGNE) * PX - 26);
        });
      });
    }

    // Lien entre deux tables, avec une « patte d'oie » du côté « plusieurs »
    function relation(ctx, a, ligneA, b, ligneB) {
      const ya = versPy(a.z) + (ENTETE + (ligneA + 0.5) * LIGNE) * PX;
      const yb = versPy(b.z) + (ENTETE + (ligneB + 0.5) * LIGNE) * PX;
      const xa = versPx(a.x + a.l);
      const xb = versPx(b.x);
      const xm = (xa + xb) / 2;
      ctx.strokeStyle = enCss(couleurs.doux);
      ctx.beginPath();
      ctx.moveTo(xa, ya);
      ctx.lineTo(xm, ya);
      ctx.lineTo(xm, yb);
      ctx.lineTo(xb, yb);
      ctx.moveTo(xb - 16, yb);
      ctx.lineTo(xb, yb - 10);
      ctx.moveTo(xb - 16, yb);
      ctx.lineTo(xb, yb + 10);
      ctx.stroke();
    }

    // Plaque Logique : quatre règles métier reliées entre elles
    function dessinerLogique(ctx) {
      const [roles, fefo, stock, atomique] = REGLES;
      const milieuX = (r) => versPx(r.x + REGLE_L / 2);
      const milieuY = (r) => versPy(r.z + REGLE_P / 2);

      ctx.strokeStyle = enCss(couleurs.doux);
      fleche(ctx, versPx(roles.x + REGLE_L), milieuY(roles), versPx(fefo.x) - 4, milieuY(fefo));
      fleche(ctx, versPx(stock.x + REGLE_L), milieuY(stock), versPx(atomique.x) - 4, milieuY(atomique));
      fleche(ctx, milieuX(roles), versPy(roles.z + REGLE_P), milieuX(stock), versPy(stock.z) - 4);
      fleche(ctx, milieuX(fefo), versPy(fefo.z + REGLE_P), milieuX(atomique), versPy(atomique.z) - 4);

      REGLES.forEach((r) => {
        const x = versPx(r.x);
        const y = versPy(r.z);
        const h = REGLE_P * PX;
        cadreElement(ctx, x, y, REGLE_L * PX, h, 16);
        ctx.fillStyle = enCss(couleurs.texte);
        ctx.font = police(500, 34);
        ctx.fillText(r.texte, x + 28, y + h / 2 + 12);
      });
    }

    // Plaque Interface : quatre cartes d'alerte et le graphique des ventes
    function dessinerInterface(ctx) {
      CARTES.forEach((c) => {
        const x = versPx(c.x);
        const y = versPy(c.z);
        const l = c.l * PX;
        const h = c.p * PX;
        cadreElement(ctx, x, y, l, h, 14);
        ctx.fillStyle = enCss(couleurs.doux);
        ctx.font = police(400, 25);
        ctx.fillText(c.texte, x + 22, y + 48);

        // Jauge
        const jx = x + 22;
        const jy = y + h - 46;
        const jl = l - 44;
        ctx.fillStyle = enCss(couleurs.traitFin);
        rectangleArrondi(ctx, jx, jy, jl, 14, 7);
        ctx.fill();
        ctx.fillStyle = enCss(couleurs.texte);
        rectangleArrondi(ctx, jx, jy, Math.max(14, jl * c.valeur), 14, 7);
        ctx.fill();
      });

      const g = GRAPHIQUE;
      const x = versPx(g.x);
      const y = versPy(g.z);
      const l = g.l * PX;
      const h = g.p * PX;
      cadreElement(ctx, x, y, l, h, 14);
      ctx.fillStyle = enCss(couleurs.doux);
      ctx.font = police(400, 26);
      ctx.fillText("Ventes par jour", x + 24, y + 50);

      const marge = 32;
      const base = y + h - 34;
      const hauteurMax = h - 112;
      const pas = (l - marge * 2) / g.barres.length;
      ctx.fillStyle = enCss(couleurs.doux);
      g.barres.forEach((valeur, i) => {
        const hb = valeur * hauteurMax;
        rectangleArrondi(ctx, x + marge + i * pas + pas * 0.22, base - hb, pas * 0.56, hb, 6);
        ctx.fill();
      });
      ctx.strokeStyle = enCss(couleurs.trait);
      ctx.beginPath();
      ctx.moveTo(x + marge, base + 1);
      ctx.lineTo(x + l - marge, base + 1);
      ctx.stroke();
    }

    // ---------------------------------------------------------------
    // 5. Moteur de rendu, caméra et plaques
    // ---------------------------------------------------------------
    let rendu;
    try {
      rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true });
    } catch (e) {
      return; // WebGL refusé au dernier moment : la version CSS reste affichée
    }
    rendu.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    rendu.setClearColor(0x000000, 0); // fond transparent : on voit la page derrière

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

    // Le « pivot » porte toute la pile : c'est lui qui s'oriente vers la souris
    const pivot = new THREE.Group();
    scene.add(pivot);

    lireCouleurs();
    const anisotropie = rendu.capabilities.getMaxAnisotropy();

    // Contour arrondi d'une zone, posé à plat sur la plaque (pour l'allumage en bleu)
    function pointsContour(zone, marge) {
      const x0 = zone.x - marge;
      const x1 = zone.x + zone.l + marge;
      const z0 = zone.z - marge;
      const z1 = zone.z + zone.p + marge;
      const r = 0.06;
      const points = [];
      const coin = (cx, cz, debut) => {
        for (let k = 0; k <= 6; k++) {
          const a = debut + (k / 6) * (Math.PI / 2);
          points.push(new THREE.Vector3(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r));
        }
      };
      coin(x1 - r, z0 + r, -Math.PI / 2);
      coin(x1 - r, z1 - r, 0);
      coin(x0 + r, z1 - r, Math.PI / 2);
      coin(x0 + r, z0 + r, Math.PI);
      return points;
    }

    const plaques = {};
    COUCHES.forEach((couche, i) => {
      const canvas = document.createElement("canvas");
      canvas.width = L * PX;
      canvas.height = P * PX;
      const texture = new THREE.CanvasTexture(canvas);
      texture.anisotropy = anisotropie;

      // Les plaques transparentes sont dessinées de bas en haut (Données d'abord)
      const ordre = (COUCHES.length - i) * 10;
      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(L, P),
        new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide })
      );
      plaque.rotation.x = -Math.PI / 2; // couchée à plat
      plaque.renderOrder = ordre;

      const groupe = new THREE.Group();
      groupe.add(plaque);
      pivot.add(groupe);

      const zones = {};
      Object.entries(ZONES[couche.cle]).forEach(([id, zone]) => {
        const materiau = new THREE.LineBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
        const contour = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pointsContour(zone, 0.04)), materiau);
        contour.position.y = 0.01;
        contour.renderOrder = ordre + 1;
        groupe.add(contour);
        zones[id] = { materiau, intensite: 0, cx: zone.x + zone.l / 2, cz: zone.z + zone.p / 2 };
      });

      plaques[couche.cle] = { couche, ctx: canvas.getContext("2d"), texture, groupe, zones };
    });

    // ---------------------------------------------------------------
    // 6. Pointillés qui relient les couches, le long des trajets
    // ---------------------------------------------------------------
    const positionsLiens = new Float32Array(CHEMINS.length * 2 * 2 * 3);
    const geoLiens = new THREE.BufferGeometry();
    geoLiens.setAttribute("position", new THREE.BufferAttribute(positionsLiens, 3));
    const materiauLiens = new THREE.LineDashedMaterial({ dashSize: 0.05, gapSize: 0.06 });
    const liens = new THREE.LineSegments(geoLiens, materiauLiens);
    pivot.add(liens);

    const pointA = new THREE.Vector3();
    const pointB = new THREE.Vector3();

    // Position (dans la pile) du centre d'une zone
    function ancre(niveau, id, cible) {
      const plaque = plaques[NIVEAUX[niveau]];
      const zone = plaque.zones[id];
      return cible.set(zone.cx, plaque.groupe.position.y + 0.012, zone.cz);
    }

    function majLiens() {
      let k = 0;
      CHEMINS.forEach((chemin) => {
        for (let s = 0; s < 2; s++) {
          ancre(s, chemin[s], pointA);
          ancre(s + 1, chemin[s + 1], pointB);
          positionsLiens.set([pointA.x, pointA.y, pointA.z, pointB.x, pointB.y, pointB.z], k);
          k += 6;
        }
      });
      geoLiens.attributes.position.needsUpdate = true;
      geoLiens.computeBoundingSphere();
      liens.computeLineDistances(); // nécessaire pour les pointillés
    }

    // ---------------------------------------------------------------
    // 7. Les données qui circulent : petites sphères bleues avec un halo
    // ---------------------------------------------------------------
    function textureHalo() {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const ctx = c.getContext("2d");
      const degrade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      degrade.addColorStop(0, "rgba(255,255,255,0.85)");
      degrade.addColorStop(0.35, "rgba(255,255,255,0.22)");
      degrade.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = degrade;
      ctx.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    }

    const geoParticule = new THREE.SphereGeometry(0.05, 16, 12);
    const materiauParticule = new THREE.MeshBasicMaterial();
    const materiauHalo = new THREE.SpriteMaterial({ map: textureHalo(), transparent: true, depthWrite: false });

    const particules = [];
    for (let i = 0; i < 16; i++) {
      const maille = new THREE.Mesh(geoParticule, materiauParticule);
      const halo = new THREE.Sprite(materiauHalo);
      halo.scale.set(0.42, 0.42, 1);
      halo.renderOrder = 100;
      maille.add(halo);
      maille.visible = false;
      pivot.add(maille);
      particules.push({ maille, actif: false, chemin: null, t: 0, sens: 1, vitesse: 0.4, prochain: 1 });
    }

    function allumer(niveau, chemin) {
      plaques[NIVEAUX[niveau]].zones[chemin[niveau]].intensite = 1;
    }

    function lancerParticule() {
      const p = particules.find((q) => !q.actif);
      if (!p) return;
      p.actif = true;
      p.chemin = CHEMINS[Math.floor(Math.random() * CHEMINS.length)];
      p.sens = Math.random() < 0.72 ? 1 : -1; // surtout des données qui montent vers l'écran
      p.t = p.sens > 0 ? 0 : 1;
      p.vitesse = 0.34 + Math.random() * 0.12;
      p.prochain = 1;
      allumer(p.sens > 0 ? 0 : 2, p.chemin);
      positionner(p);
      p.maille.visible = true;
    }

    function positionner(p) {
      const segment = p.t < 0.5 ? 0 : 1;
      let u = (p.t - segment * 0.5) * 2;
      u = u * u * (3 - 2 * u); // ralentit au départ et à l'arrivée de chaque couche
      ancre(segment, p.chemin[segment], pointA);
      ancre(segment + 1, p.chemin[segment + 1], pointB);
      p.maille.position.lerpVectors(pointA, pointB, u);
    }

    function avancerParticule(p, dt) {
      p.t += p.sens * p.vitesse * dt;
      // Passage par la couche Logique
      if (p.prochain === 1 && ((p.sens > 0 && p.t >= 0.5) || (p.sens < 0 && p.t <= 0.5))) {
        allumer(1, p.chemin);
        p.prochain = 0;
      }
      // Arrivée
      if (p.t >= 1 || p.t <= 0) {
        allumer(p.sens > 0 ? 2 : 0, p.chemin);
        p.actif = false;
        p.maille.visible = false;
        return;
      }
      positionner(p);
    }

    // Les zones allumées s'éteignent doucement
    function majZones(dt) {
      Object.values(plaques).forEach((plaque) => {
        Object.values(plaque.zones).forEach((zone) => {
          if (zone.intensite > 0.002) {
            zone.intensite *= Math.exp(-dt * 2.2);
            zone.materiau.opacity = zone.intensite;
          } else if (zone.materiau.opacity !== 0) {
            zone.intensite = 0;
            zone.materiau.opacity = 0;
          }
        });
      });
    }

    // ---------------------------------------------------------------
    // 8. Couleurs : appliquées au démarrage et à chaque changement de thème
    // ---------------------------------------------------------------
    function appliquerCouleurs() {
      lireCouleurs();
      Object.values(plaques).forEach((plaque) => {
        dessinerPlaque(plaque.ctx, plaque.couche);
        plaque.texture.needsUpdate = true;
        Object.values(plaque.zones).forEach((zone) => zone.materiau.color.copy(couleurs.bleu));
      });
      materiauLiens.color.copy(couleurs.connecteur);
      materiauParticule.color.copy(couleurs.bleu);
      materiauHalo.color.copy(couleurs.bleu);
      dessiner();
    }
    new MutationObserver(appliquerCouleurs).observe(racine, { attributes: true, attributeFilter: ["data-theme"] });

    // ---------------------------------------------------------------
    // 9. Caméra et taille de la toile
    // ---------------------------------------------------------------
    function placerCamera(aspect) {
      // Sur un cadre étroit, la caméra recule pour que toute la pile reste visible
      const distance = 12.8 * Math.max(1, 1.18 / aspect);
      const elevation = 0.52; // angle au-dessus de l'horizon (environ 30°)
      const azimut = 0.6;     // angle autour de la pile (environ 34°)
      camera.position.set(
        distance * Math.cos(elevation) * Math.sin(azimut),
        distance * Math.sin(elevation),
        distance * Math.cos(elevation) * Math.cos(azimut)
      );
      camera.lookAt(0, -0.15, 0);
    }

    function redimensionner() {
      const largeur = cadre.clientWidth;
      const hauteur = cadre.clientHeight;
      if (!largeur || !hauteur) return;
      rendu.setSize(largeur, hauteur, false);
      camera.aspect = largeur / hauteur;
      camera.updateProjectionMatrix();
      placerCamera(camera.aspect);
      dessiner();
    }
    if ("ResizeObserver" in window) new ResizeObserver(redimensionner).observe(cadre);
    else window.addEventListener("resize", redimensionner);

    // ---------------------------------------------------------------
    // 10. Souris : la pile s'oriente doucement vers le pointeur
    // ---------------------------------------------------------------
    const cible = { x: 0, y: 0 };
    const actuel = { x: 0, y: 0 };
    window.addEventListener("pointermove", (e) => {
      cible.x = e.clientX / window.innerWidth - 0.5;
      cible.y = e.clientY / window.innerHeight - 0.5;
    }, { passive: true });

    // ---------------------------------------------------------------
    // 11. Animation : la pile s'ouvre au chargement, puis les données circulent
    // ---------------------------------------------------------------
    const DUREE_OUVERTURE = 1.8; // secondes
    let ouverture = mouvementReduit.matches ? DUREE_OUVERTURE : 0;
    const adoucir = (t) => 1 - Math.pow(1 - t, 3);
    const avancement = () => adoucir(Math.min(1, ouverture / DUREE_OUVERTURE));

    function majOuverture() {
      const p = avancement();
      COUCHES.forEach((couche) => { plaques[couche.cle].groupe.position.y = couche.y * p; });
      majLiens();
    }

    function dessiner() {
      rendu.render(scene, camera);
    }

    const horloge = new THREE.Clock();
    let temps = 0;
    let avantParticule = 0.3;
    let enCours = false;
    let visible = true;

    function image() {
      if (!enCours) return;
      requestAnimationFrame(image);

      const dt = Math.min(horloge.getDelta(), 0.05); // évite un saut après une pause
      temps += dt;

      if (ouverture < DUREE_OUVERTURE) {
        ouverture = Math.min(DUREE_OUVERTURE, ouverture + dt);
        majOuverture();
      }

      // Rattrapage progressif de la souris
      const lissage = 1 - Math.pow(0.002, dt);
      actuel.x += (cible.x - actuel.x) * lissage;
      actuel.y += (cible.y - actuel.y) * lissage;

      const p = avancement();
      pivot.rotation.y = (1 - p) * -0.45 + Math.sin(temps * 0.25) * 0.05 + actuel.x * 0.45;
      pivot.rotation.x = actuel.y * 0.12;
      pivot.position.y = Math.sin(temps * 0.6) * 0.04; // la pile flotte légèrement

      // Les données commencent à circuler quand la pile est presque ouverte
      if (ouverture > DUREE_OUVERTURE * 0.75) {
        avantParticule -= dt;
        if (avantParticule <= 0) {
          lancerParticule();
          avantParticule = 0.45 + Math.random() * 0.6;
        }
      }
      particules.forEach((q) => { if (q.actif) avancerParticule(q, dt); });
      majZones(dt);

      dessiner();
    }

    function lancer() {
      if (enCours || mouvementReduit.matches || !visible || document.hidden) return;
      enCours = true;
      horloge.getDelta(); // remet l'horloge à zéro
      requestAnimationFrame(image);
    }
    function arreter() { enCours = false; }

    // Pause quand l'accueil sort de l'écran
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entrees) => {
        visible = entrees[0].isIntersecting;
        if (visible) lancer(); else arreter();
      }).observe(cadre);
    }
    // Pause quand l'onglet est caché
    document.addEventListener("visibilitychange", () => (document.hidden ? arreter() : lancer()));
    // Si le réglage « réduire les animations » change pendant la visite
    mouvementReduit.addEventListener("change", () => {
      if (mouvementReduit.matches) {
        arreter();
        afficherImmobile();
      } else {
        lancer();
      }
    });

    // Version immobile : pile ouverte, un trajet allumé pour montrer le principe
    function afficherImmobile() {
      ouverture = DUREE_OUVERTURE;
      majOuverture();
      pivot.rotation.set(0, 0, 0);
      pivot.position.y = 0;
      particules.forEach((q) => { q.actif = false; q.maille.visible = false; });
      const chemin = CHEMINS[1];
      for (let niveau = 0; niveau < 3; niveau++) {
        const zone = plaques[NIVEAUX[niveau]].zones[chemin[niveau]];
        zone.intensite = 1;
        zone.materiau.opacity = 1;
      }
      dessiner();
    }

    // ---------------------------------------------------------------
    // 12. Premier affichage
    // ---------------------------------------------------------------
    majOuverture();
    pivot.rotation.y = mouvementReduit.matches ? 0 : -0.45;
    redimensionner();
    appliquerCouleurs();
    // Si la police arrive après le premier dessin, on redessine les plaques avec elle
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(appliquerCouleurs);
    if (mouvementReduit.matches) afficherImmobile();
    conteneur.classList.add("scene-3d--active"); // fondu : la toile apparaît, la version CSS s'efface
    lancer();
  }
})();
