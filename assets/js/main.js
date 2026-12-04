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
  // 6. Visionneuse : agrandit les captures de PharmaGest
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
});
