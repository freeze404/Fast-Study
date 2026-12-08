/* bibliotheque.js — affichage, filtres et recherche de la page Bibliothèque */

document.addEventListener("DOMContentLoaded", () => {
  const grille = document.getElementById("lib-grille");
  if (!grille || typeof BIBLIOTHEQUE === "undefined") return;

  const puces = document.getElementById("lib-domaines");
  const champRecherche = document.getElementById("lib-recherche");
  const selectNiveau = document.getElementById("lib-niveau");
  const compteur = document.getElementById("lib-compteur");

  const nomDomaine = Object.fromEntries(BIBLIOTHEQUE.domaines.map(d => [d.id, d.nom]));
  let domaineActif = "tous";

  // Échappe le texte avant de l'insérer dans le HTML
  function esc(texte) {
    return String(texte ?? "").replace(/[&<>"']/g, c => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
    ));
  }

  // Enlève les accents et la casse pour une recherche tolérante
  function normaliser(texte) {
    return String(texte ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  /* ---------- Puces de domaines ---------- */
  function dessinerPuces() {
    const total = BIBLIOTHEQUE.livres.length;
    const tout = `<button type="button" class="chip${domaineActif === "tous" ? " active" : ""}" data-domaine="tous">
      Tous <span class="chip-count">${total}</span></button>`;
    const parDomaine = BIBLIOTHEQUE.domaines.map(d => {
      const n = BIBLIOTHEQUE.livres.filter(l => l.domaine === d.id).length;
      return `<button type="button" class="chip${domaineActif === d.id ? " active" : ""}" data-domaine="${esc(d.id)}">
        ${esc(d.nom)} <span class="chip-count">${n}</span></button>`;
    }).join("");
    puces.innerHTML = tout + parDomaine;
  }

  puces.addEventListener("click", (e) => {
    const bouton = e.target.closest(".chip");
    if (!bouton) return;
    domaineActif = bouton.dataset.domaine;
    dessinerPuces();
    afficher();
  });

  /* ---------- Bouton d'action d'un livre ---------- */
  function boutonAction(livre) {
    if (livre.fichier) {
      return `<a class="btn btn-primary lib-btn" href="${esc(livre.fichier)}" download>Télécharger ↓</a>`;
    }
    if (livre.lien) {
      return `<a class="btn btn-dark lib-btn" href="${esc(livre.lien)}" target="_blank" rel="noopener noreferrer">Accéder au livre ↗</a>`;
    }
    return `<span class="btn lib-btn lib-btn-off" aria-disabled="true">Bientôt disponible</span>`;
  }

  /* ---------- Affichage des cartes ---------- */
  function afficher() {
    const recherche = normaliser(champRecherche.value.trim());
    const niveau = selectNiveau.value;

    const resultats = BIBLIOTHEQUE.livres.filter(l => {
      if (domaineActif !== "tous" && l.domaine !== domaineActif) return false;
      if (niveau !== "tous" && l.niveau !== niveau && l.niveau !== "Tous") return false;
      if (recherche) {
        const texte = normaliser([l.titre, l.auteur, l.resume, nomDomaine[l.domaine]].join(" "));
        if (!texte.includes(recherche)) return false;
      }
      return true;
    });

    compteur.textContent = resultats.length === 0
      ? "Aucun ouvrage"
      : resultats.length === 1 ? "1 ouvrage" : `${resultats.length} ouvrages`;

    if (resultats.length === 0) {
      const nom = domaineActif !== "tous" ? nomDomaine[domaineActif] : null;
      grille.innerHTML = `
        <div class="lib-vide">
          <strong>Aucun ouvrage trouvé.</strong>
          <p>${nom && !recherche
            ? `La section « ${esc(nom)} » n'a pas encore de livre. Revenez bientôt.`
            : "Essayez un autre mot-clé, un autre niveau ou un autre domaine."}</p>
        </div>`;
      return;
    }

    grille.innerHTML = resultats.map(l => `
      <article class="lib-card">
        <div class="lib-card-top">
          <span class="lib-domaine">${esc(nomDomaine[l.domaine] || l.domaine)}</span>
          <span class="lib-niveau">${esc(l.niveau)}</span>
        </div>
        <h3>${esc(l.titre)}</h3>
        <div class="lib-auteur">${esc(l.auteur)} · ${esc(l.langue)}</div>
        <p>${esc(l.resume)}</p>
        ${boutonAction(l)}
      </article>`).join("");
  }

  champRecherche.addEventListener("input", afficher);
  selectNiveau.addEventListener("change", afficher);

  dessinerPuces();
  afficher();
});
