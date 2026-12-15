// =====================================================================
// Interactions du portfolio.
// Toute la page reste lisible sans ce script : il ne fait qu'ajouter du confort.
// (La scène 3D de l'accueil est gérée à part, dans scene3d.js.)
// =====================================================================

document.addEventListener("DOMContentLoaded", () => {
  const racine = document.documentElement;
  const mouvementReduit = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------------------------------------------------------------
  // 1. Thème clair / sombre (choix mémorisé dans le navigateur)
  // ---------------------------------------------------------------
  const boutonTheme = document.querySelector(".theme-bascule");
  const metaCouleur = document.querySelector('meta[name="theme-color"]');

  const themeActuel = () => (racine.getAttribute("data-theme") === "light" ? "light" : "dark");

  function mettreAJourBoutonTheme() {
    const clair = themeActuel() === "light";
    boutonTheme.setAttribute("aria-label", clair ? "Passer en mode sombre" : "Passer en mode clair");
    if (metaCouleur) metaCouleur.setAttribute("content", clair ? "#FFFFFF" : "#000000");
  }

  function appliquerTheme(theme) {
    racine.setAttribute("data-theme", theme);
    try { localStorage.setItem("theme", theme); } catch (e) { /* stockage bloqué : pas grave */ }
    mettreAJourBoutonTheme();
  }

  if (boutonTheme) {
    mettreAJourBoutonTheme();
    boutonTheme.addEventListener("click", () => {
      const suivant = themeActuel() === "light" ? "dark" : "light";
      // Fondu enchaîné entre les deux thèmes quand le navigateur le permet
      if (document.startViewTransition && !mouvementReduit.matches) {
        document.startViewTransition(() => appliquerTheme(suivant));
      } else {
        appliquerTheme(suivant);
      }
    });
  }

  // ---------------------------------------------------------------
  // 2. Menu déroulant sur téléphone
  // ---------------------------------------------------------------
  const boutonMenu = document.querySelector(".menu-bascule");
  const nav = document.querySelector(".nav");

  function fermerMenu() {
    nav.classList.remove("nav--ouverte");
    boutonMenu.setAttribute("aria-expanded", "false");
    boutonMenu.setAttribute("aria-label", "Ouvrir le menu");
  }

  if (boutonMenu && nav) {
    boutonMenu.addEventListener("click", () => {
      const ouvert = nav.classList.toggle("nav--ouverte");
      boutonMenu.setAttribute("aria-expanded", String(ouvert));
      boutonMenu.setAttribute("aria-label", ouvert ? "Fermer le menu" : "Ouvrir le menu");
    });

    // Un clic sur un lien, en dehors du menu, ou la touche Échap referme le menu
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) fermerMenu(); });
    document.addEventListener("click", (e) => {
      if (nav.classList.contains("nav--ouverte") && !nav.contains(e.target) && !boutonMenu.contains(e.target)) fermerMenu();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("nav--ouverte")) {
        fermerMenu();
        boutonMenu.focus();
      }
    });
  }

  // ---------------------------------------------------------------
  // 3. En-tête : un trait apparaît sous la barre dès qu'on défile
  // ---------------------------------------------------------------
  const entete = document.querySelector(".entete");
  const majEntete = () => entete.classList.toggle("est-defile", window.scrollY > 8);
  majEntete();
  window.addEventListener("scroll", majEntete, { passive: true });

  // ---------------------------------------------------------------
  // 4. Nom géant de l'accueil : sa taille est calculée pour qu'il occupe
  //    exactement toute la largeur disponible, quel que soit l'écran.
  // ---------------------------------------------------------------
  const famille = document.querySelector(".accueil__famille");
  if (famille) {
    let derniereLargeur = 0;

    function ajusterNom() {
      const largeurDispo = famille.parentElement.clientWidth;
      if (!largeurDispo || largeurDispo === derniereLargeur) return; // rien n'a changé
      derniereLargeur = largeurDispo;

      famille.style.fontSize = "";                       // repart de la taille définie dans le CSS
      const largeurTexte = famille.getBoundingClientRect().width;
      if (!largeurTexte) return;
      const taille = parseFloat(getComputedStyle(famille).fontSize);
      // Règle de trois : si le texte fait X px à cette taille, quelle taille pour faire largeurDispo px ?
      famille.style.fontSize = `${Math.floor((taille * largeurDispo / largeurTexte) * 100) / 100}px`;
    }

    ajusterNom();
    // La police arrive parfois après le premier affichage : on recalcule quand elle est prête
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { derniereLargeur = 0; ajusterNom(); });
    }
    if ("ResizeObserver" in window) new ResizeObserver(ajusterNom).observe(famille.parentElement);
    else window.addEventListener("resize", ajusterNom);
  }

  // ---------------------------------------------------------------
  // 5. Menu : souligne la section en cours de lecture
  // ---------------------------------------------------------------
  const liensNav = document.querySelectorAll(".nav__lien");
  if ("IntersectionObserver" in window && liensNav.length) {
    const espion = new IntersectionObserver((entrees) => {
      entrees.forEach((entree) => {
        if (!entree.isIntersecting) return;
        liensNav.forEach((lien) => {
          const actif = lien.getAttribute("href") === "#" + entree.target.id;
          if (actif) lien.setAttribute("aria-current", "true");
          else lien.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });

    // L'accueil est observé aussi : y revenir retire le soulignement
    ["accueil", "projets", "competences", "parcours", "contact"].forEach((id) => {
      const section = document.getElementById(id);
      if (section) espion.observe(section);
    });
  }

  // ---------------------------------------------------------------
  // 6. Visionneuse : agrandit les captures de PharmaGest et de Zaitra
  // ---------------------------------------------------------------
  const visionneuse = document.querySelector(".visionneuse");
  if (visionneuse && typeof visionneuse.showModal === "function") {
    const image = visionneuse.querySelector(".visionneuse__image");

    document.querySelectorAll(".capture__lien").forEach((lien) => {
      lien.addEventListener("click", (e) => {
        e.preventDefault();
        const miniature = lien.querySelector("img");
        image.src = lien.href;
        image.alt = miniature ? miniature.alt : "";
        visionneuse.showModal();
      });
    });

    visionneuse.querySelector(".visionneuse__fermer").addEventListener("click", () => visionneuse.close());
    // Un clic sur le fond sombre ferme la visionneuse (Échap est géré par le navigateur)
    visionneuse.addEventListener("click", (e) => { if (e.target === visionneuse) visionneuse.close(); });
    visionneuse.addEventListener("close", () => { image.removeAttribute("src"); image.alt = ""; });
  }

  // ---------------------------------------------------------------
  // 7. Bouton « Copier l'adresse e-mail »
  // ---------------------------------------------------------------
  const annonce = document.getElementById("annonce-copie");
  if (navigator.clipboard && window.isSecureContext) {
    document.querySelectorAll("[data-copier]").forEach((bouton) => {
      bouton.hidden = false;
      let minuteur;
      bouton.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(bouton.dataset.copier);
          bouton.classList.add("est-copie");
          bouton.setAttribute("aria-label", "Adresse e-mail copiée");
          if (annonce) annonce.textContent = "Adresse e-mail copiée.";
          clearTimeout(minuteur);
          minuteur = setTimeout(() => {
            bouton.classList.remove("est-copie");
            bouton.setAttribute("aria-label", "Copier l'adresse e-mail");
            if (annonce) annonce.textContent = "";
          }, 2000);
        } catch (e) { /* copie refusée par le navigateur : le lien mailto reste disponible */ }
      });
    });
  }

  // ---------------------------------------------------------------
  // 7 bis. Compétences : les tuiles apparaissent en cascade, rangée par rangée
  // ---------------------------------------------------------------
  const rangees = document.querySelectorAll(".couche");
  if (rangees.length && "IntersectionObserver" in window && !mouvementReduit.matches) {
    rangees.forEach((rangee) => {
      rangee.querySelectorAll(".techno").forEach((tuile, i) => tuile.style.setProperty("--i", i));
    });
    racine.classList.add("technos-animees");
    const observateurTuiles = new IntersectionObserver((entrees) => {
      entrees.forEach((entree) => {
        if (!entree.isIntersecting) return;
        entree.target.classList.add("est-visible");
        observateurTuiles.unobserve(entree.target); // une seule fois
      });
    }, { rootMargin: "0px 0px -10% 0px" });
    rangees.forEach((rangee) => observateurTuiles.observe(rangee));
  }

  // ---------------------------------------------------------------
  // 7 ter. Parcours : la bande lumineuse se remplit au fil du défilement
  //    La « lumière » avance au niveau d'une ligne placée aux 2/3 de l'écran :
  //    chaque segment se remplit quand elle le traverse, chaque cercle s'allume
  //    quand elle l'atteint. Sans animation, tout reste allumé (voir le CSS).
  // ---------------------------------------------------------------
  const etapes = Array.from(document.querySelectorAll(".etape"));
  if (etapes.length && !mouvementReduit.matches) {
    racine.classList.add("parcours-anime");
    let attenteParcours = 0;

    function majParcours() {
      attenteParcours = 0;
      const ligne = window.innerHeight * 0.66;
      etapes.forEach((etape) => {
        const noeud = etape.querySelector(".etape__noeud").getBoundingClientRect();
        const lien = etape.querySelector(".etape__lien").getBoundingClientRect();
        etape.classList.toggle("est-atteinte", ligne >= noeud.top + noeud.height / 2);
        const part = lien.height ? (ligne - lien.top) / lien.height : 0;
        etape.style.setProperty("--remplissage", Math.max(0, Math.min(1, part)).toFixed(3));
      });
    }

    window.addEventListener("scroll", () => {
      if (!attenteParcours) attenteParcours = requestAnimationFrame(majParcours);
    }, { passive: true });
    window.addEventListener("resize", majParcours);
    majParcours();
  }

  // ---------------------------------------------------------------
  // 8. Projets : galerie horizontale pilotée par le défilement
  //    En faisant défiler la page vers le bas, la scène reste fixée à l'écran
  //    et les projets glissent de droite à gauche. Activée seulement sur grand
  //    écran, si les animations ne sont pas réduites et si chaque projet tient
  //    dans la hauteur de l'écran ; sinon les projets restent empilés.
  // ---------------------------------------------------------------
  const defile = document.querySelector(".defile");
  const scene = document.querySelector(".defile__scene");
  const piste = document.querySelector(".defile__piste");
  const panneaux = Array.from(document.querySelectorAll(".panneau"));
  const barre = document.querySelector(".defile__barre");
  const fiche = document.querySelector(".fiche");

  if (defile && scene && piste && barre && panneaux.length) {
    const ecranAdapte = window.matchMedia("(min-width: 64rem) and (min-height: 36rem)");
    let actif = false;
    let debut = 0;      // position de défilement où la scène se fixe
    let distance = 0;   // longueur totale du glissement horizontal, en pixels
    let largeur = 1;    // largeur d'un panneau (celle de l'écran)
    let actuel = 0;     // décalage affiché
    let cible = 0;      // décalage demandé par le défilement
    let enCours = false;

    // Barre de progression : un bouton par projet, qui mène directement au projet
    const liste = barre.querySelector(".defile__points");
    const compteur = barre.querySelector(".defile__actuel");
    barre.querySelector(".defile__total").textContent = String(panneaux.length).padStart(2, "0");
    const points = panneaux.map((panneau, i) => {
      const element = document.createElement("li");
      const bouton = document.createElement("button");
      bouton.type = "button";
      bouton.className = "defile__point";
      bouton.textContent = panneau.dataset.nom;
      bouton.addEventListener("click", () => allerA(i, "smooth"));
      element.appendChild(bouton);
      liste.appendChild(element);
      return bouton;
    });

    function mesurer() {
      const hauteurEntete = entete.offsetHeight;
      racine.style.setProperty("--hauteur-entete-reelle", `${hauteurEntete}px`);
      largeur = scene.clientWidth || 1;
      distance = largeur * (panneaux.length - 1);
      // La section doit être assez haute pour « contenir » tout le glissement horizontal
      defile.style.height = `${scene.offsetHeight + distance}px`;
      debut = defile.getBoundingClientRect().top + window.scrollY - hauteurEntete;
    }

    // Chaque projet doit tenir entièrement dans la hauteur de la scène
    const toutTient = () => panneaux.every(
      (p) => p.querySelector(".panneau__corps").offsetHeight <= p.clientHeight + 1
    );

    const calculerCible = () => Math.min(distance, Math.max(0, window.scrollY - debut));

    // Applique le décalage et donne à chaque panneau sa position (--d) pour les effets de profondeur
    function dessiner() {
      piste.style.transform = `translate3d(${-actuel}px, 0, 0)`;
      if (scene.scrollLeft) scene.scrollLeft = 0; // le navigateur peut décaler la scène lors d'un focus
      const position = actuel / largeur;
      panneaux.forEach((panneau, i) => {
        const d = Math.max(-1, Math.min(1, i - position));
        panneau.style.setProperty("--d", d.toFixed(4));
        panneau.style.setProperty("--ad", Math.abs(d).toFixed(4));
      });
      const index = Math.round(position);
      compteur.textContent = String(index + 1).padStart(2, "0");
      points.forEach((bouton, i) => {
        bouton.style.setProperty("--remplissage", Math.max(0, Math.min(1, position - i + 1)).toFixed(4));
        if (i === index) bouton.setAttribute("aria-current", "true");
        else bouton.removeAttribute("aria-current");
      });
    }

    // Lissage : le décalage affiché rattrape la cible en douceur, image après image
    function boucle() {
      const ecart = cible - actuel;
      actuel = Math.abs(ecart) < 0.5 ? cible : actuel + ecart * 0.12;
      dessiner();
      if (actuel !== cible) requestAnimationFrame(boucle);
      else enCours = false;
    }

    function surDefilement() {
      if (!actif) return;
      cible = calculerCible();
      if (!enCours) {
        enCours = true;
        requestAnimationFrame(boucle);
      }
    }

    function allerA(i, comportement) {
      window.scrollTo({ top: debut + i * largeur, behavior: comportement });
    }

    function activer() {
      actif = true;
      racine.classList.add("defile--actif");
      racine.classList.remove("panneaux-glissent");
      barre.hidden = false;
      // En galerie, les détails s'ouvrent dans le panneau latéral : on referme les blocs dépliés
      panneaux.forEach((p) => p.querySelector(".projet__detail")?.removeAttribute("open"));
      // Les images situées hors champ (à droite) sont chargées tout de suite pour éviter un vide
      piste.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = "eager"; });
      mesurer();
      actuel = cible = calculerCible();
      dessiner();
    }

    function desactiver() {
      actif = false;
      racine.classList.remove("defile--actif");
      barre.hidden = true;
      defile.style.height = "";
      piste.style.transform = "";
      panneaux.forEach((p) => { p.style.removeProperty("--d"); p.style.removeProperty("--ad"); });
      if (fiche && fiche.open) fiche.close();
    }

    // Mode normal sur téléphone : chaque panneau glisse depuis la droite en apparaissant
    let observateur = null;
    function preparerGlissement() {
      if (mouvementReduit.matches || !("IntersectionObserver" in window)) {
        racine.classList.remove("panneaux-glissent");
        return;
      }
      racine.classList.add("panneaux-glissent");
      if (!observateur) {
        observateur = new IntersectionObserver((entrees) => {
          entrees.forEach((entree) => {
            if (entree.isIntersecting) entree.target.classList.add("est-visible");
          });
        }, { rootMargin: "0px 0px -12% 0px" });
        panneaux.forEach((p) => observateur.observe(p));
      }
    }

    // Choisit le bon mode selon l'écran ; appelé au chargement et à chaque redimensionnement
    function evaluer() {
      const voulu = ecranAdapte.matches && !mouvementReduit.matches;
      if (voulu) {
        if (!actif) activer();
        else { mesurer(); actuel = cible = calculerCible(); dessiner(); }
        if (!toutTient()) desactiver(); // écran trop bas pour au moins un projet
      } else if (actif) {
        desactiver();
      }
      if (!actif) preparerGlissement();
    }

    // Clavier : la touche Tab fait défiler la page jusqu'au projet qui reçoit le focus
    piste.addEventListener("focusin", (e) => {
      if (!actif) return;
      const i = panneaux.findIndex((p) => p.contains(e.target));
      if (i < 0) return;
      if (Math.round(actuel / largeur) !== i) {
        allerA(i, "auto");
        actuel = cible = i * largeur;
      }
      dessiner();
    });

    // Détails d'un projet : en galerie, ils s'ouvrent dans le panneau latéral.
    // Le contenu y est déplacé (pas copié), puis remis à sa place à la fermeture.
    if (fiche && typeof fiche.showModal === "function") {
      const titreFiche = fiche.querySelector(".fiche__titre");
      const contenuFiche = fiche.querySelector(".fiche__contenu");
      let detailsOrigine = null;
      let contenuDeplace = null;

      panneaux.forEach((panneau) => {
        const details = panneau.querySelector(".projet__detail");
        if (!details) return;
        details.querySelector("summary").addEventListener("click", (e) => {
          if (!actif) return; // en mode normal, le bloc se déplie comme d'habitude
          e.preventDefault();
          detailsOrigine = details;
          contenuDeplace = details.querySelector(".projet__detail-contenu");
          titreFiche.textContent = panneau.dataset.nom;
          contenuFiche.appendChild(contenuDeplace);
          fiche.scrollTop = 0;
          fiche.showModal();
        });
      });

      fiche.querySelector(".fiche__fermer").addEventListener("click", () => fiche.close());
      fiche.addEventListener("click", (e) => { if (e.target === fiche) fiche.close(); });
      fiche.addEventListener("close", () => {
        if (contenuDeplace && detailsOrigine) detailsOrigine.appendChild(contenuDeplace);
        contenuDeplace = detailsOrigine = null;
      });
    }

    evaluer();
    window.addEventListener("scroll", surDefilement, { passive: true });
    let attenteRedim = 0;
    window.addEventListener("resize", () => {
      cancelAnimationFrame(attenteRedim);
      attenteRedim = requestAnimationFrame(evaluer);
    });
    window.addEventListener("load", evaluer); // après le chargement des polices et des images
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(evaluer);
    ecranAdapte.addEventListener?.("change", evaluer);
    mouvementReduit.addEventListener?.("change", evaluer);
  }
});
