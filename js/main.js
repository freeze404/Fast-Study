/* main.js — comportements interactifs communs et par page */

document.addEventListener("DOMContentLoaded", () => {
  initNavToggle();
  initTicker();
  initEtudiantPortal();
  initCoursEnLigne();
  initDevBadge();
});

/* ---------- Badge "Développeur" (pied de page, sur toutes les pages) ---------- */
function initDevBadge() {
  const btn = document.getElementById("dev-info-btn");
  const popup = document.getElementById("dev-info-popup");
  if (!btn || !popup) return;

  function fermer() {
    popup.classList.remove("show");
    btn.setAttribute("aria-expanded", "false");
  }
  function basculer(e) {
    e.stopPropagation();
    const ouvert = popup.classList.toggle("show");
    btn.setAttribute("aria-expanded", String(ouvert));
  }

  btn.addEventListener("click", basculer);
  document.addEventListener("click", (e) => {
    if (!popup.contains(e.target) && e.target !== btn) fermer();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") fermer();
  });
}

// Le diaporama démarre une fois toutes les images chargées (ou absentes)
window.addEventListener("load", initCarousel);

/* ---------- Menu mobile ---------- */
function initNavToggle() {
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if (!toggle || !links) return;
  toggle.addEventListener("click", () => links.classList.toggle("open"));
}

/* ---------- Bandeau d'actualités défilant (page d'accueil) ---------- */
function initTicker() {
  const track = document.querySelector(".ticker-track");
  if (!track || typeof ENSTMO_DB === "undefined") return;
  const items = ENSTMO_DB.actualites
    .slice(0, 5)
    .map(a => `<span>• ${a.titre}</span>`)
    .join("");
  track.innerHTML = items + items; // dupliqué pour un défilement continu
}

/* ---------- Portail étudiant (etudiant.html) ---------- */

// Correspondance niveau -> semestres, telle que définie pour l'ENSTMO
const NIVEAUX_SEMESTRES = {
  "1": ["S1", "S2"],
  "2": ["S3", "S4"],
  "3": ["S5", "S6"],
  "4": ["S7", "S8"],
  "5": ["S9", "S10"],
};

function initEtudiantPortal() {
  const form = document.getElementById("form-matricule");
  if (!form) return;

  const niveauSelect = document.getElementById("niveau-select");
  const semestreSelect = document.getElementById("semestre-select");

  // Le semestre disponible dépend du niveau choisi
  niveauSelect.addEventListener("change", () => {
    const niveau = niveauSelect.value;
    if (!niveau) {
      semestreSelect.innerHTML = '<option value="">-- Choisissez d\'abord un niveau --</option>';
      semestreSelect.disabled = true;
      return;
    }
    const options = NIVEAUX_SEMESTRES[niveau]
      .map(code => `<option value="${code}">${code}</option>`)
      .join("");
    semestreSelect.innerHTML = '<option value="">-- Choisir un semestre --</option>' + options;
    semestreSelect.disabled = false;
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const saisie = document.getElementById("matricule-input").value.trim();
    const semestreCode = semestreSelect.value;
    const errorBox = document.getElementById("matricule-error");
    const bouton = form.querySelector("button[type=submit]");
    const dossier = document.getElementById("dossier");

    function erreur(message) {
      errorBox.textContent = message;
      errorBox.classList.add("show");
      dossier.classList.remove("show");
    }

    if (!niveauSelect.value || !semestreCode) {
      erreur("Veuillez choisir un niveau, puis un semestre, avant de valider.");
      return;
    }

    const texteBouton = bouton.textContent;
    bouton.disabled = true;
    bouton.textContent = "Recherche en cours…";
    try {
      const donnees = await chargerDossier(saisie, niveauSelect.value, semestreCode);
      errorBox.classList.remove("show");
      afficherDossier(donnees);
    } catch (err) {
      erreur(err && err.message ? err.message : "Une erreur est survenue. Réessayez dans un instant.");
    } finally {
      bouton.disabled = false;
      bouton.textContent = texteBouton;
    }
  });

  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
    });
  });
}

/* ---------- Lecture des notes (GitHub Pages : pas de serveur) ----------
 * Les notes sont dans donnees/S<n>.js, CHIFFRÉES : chaque dossier est verrouillé
 * par une clé calculée à partir du matricule (PBKDF2 + AES-GCM). Le navigateur
 * refait le même calcul avec le matricule saisi : seul le bon matricule ouvre
 * le bon dossier. Rien n'est envoyé sur Internet au moment de la recherche.
 */
function octetsDepuisBase64(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function chargerFichierSemestre(code) {
  window.FS_NOTES = window.FS_NOTES || {};
  if (window.FS_NOTES[code]) return Promise.resolve(window.FS_NOTES[code]);
  // Chargement par balise <script> (et non fetch) : fonctionne aussi en ouvrant le site depuis un dossier local
  return new Promise((resolve, reject) => {
    const el = document.createElement("script");
    el.src = `donnees/${encodeURIComponent(code)}.js`;
    el.onload = () => (window.FS_NOTES[code] ? resolve(window.FS_NOTES[code]) : reject(new Error("vide")));
    el.onerror = () => { el.remove(); reject(new Error("absent")); };
    document.head.appendChild(el);
  });
}

async function chargerDossier(saisie, niveau, codeSemestre) {
  const matricule = saisie.replace(/\s+/g, "").toUpperCase();
  if (!matricule) throw new Error("Veuillez saisir votre matricule.");
  if (!(NIVEAUX_SEMESTRES[niveau] || []).includes(codeSemestre)) {
    throw new Error(`Le semestre ${codeSemestre} ne correspond pas au niveau ${niveau}.`);
  }
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error("Ce navigateur ne permet pas le déchiffrement. Ouvrez le site en https:// avec un navigateur récent (Chrome, Edge, Firefox, Safari).");
  }

  let fichier;
  try {
    fichier = await chargerFichierSemestre(codeSemestre);
  } catch (_) {
    throw new Error(`Les notes du ${codeSemestre} ne sont pas encore publiées. Vérifiez votre connexion ou réessayez plus tard.`);
  }

  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(matricule), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: octetsDepuisBase64(fichier.salt), iterations: fichier.iter }, base, 384));
  const identifiant = Array.from(bits.slice(0, 16), b => b.toString(16).padStart(2, "0")).join("");
  const chiffre = fichier.dossiers[identifiant];
  if (!chiffre) {
    throw new Error("Aucun dossier ne correspond à ce matricule pour ce niveau et ce semestre. Vérifiez la saisie ou contactez la scolarité.");
  }

  try {
    const brut = octetsDepuisBase64(chiffre);
    const cle = await crypto.subtle.importKey("raw", bits.slice(16), "AES-GCM", false, ["decrypt"]);
    const clair = await crypto.subtle.decrypt({ name: "AES-GCM", iv: brut.slice(0, 12) }, cle, brut.slice(12));
    return JSON.parse(new TextDecoder().decode(clair));
  } catch (_) {
    throw new Error("Le dossier n'a pas pu être lu. Contactez la scolarité.");
  }
}

function echapper(texte) {
  return String(texte ?? "").replace(/[&<>"']/g, c => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

const LIBELLES_DECISION = { V: "Validé", VC: "Validé par compensation", NV: "Non validé" };

function formaterNote(valeur) {
  return (valeur === null || valeur === undefined) ? "—" : Number(valeur).toFixed(2);
}

function badgeDecision(decision) {
  if (!decision) return "—";
  const classe = (decision === "V" || decision === "VC") ? "badge-ok" : "badge-warn";
  const titre = LIBELLES_DECISION[decision] || decision;
  return `<span class="${classe}" title="${echapper(titre)}">${echapper(decision)}</span>`;
}

function afficherDossier(d) {
  const sem = d.semestre;
  document.getElementById("dossier").classList.add("show");
  document.getElementById("dossier-nom").textContent = d.nom;
  document.getElementById("dossier-meta").textContent =
    `${d.matricule} — ${d.filiere}, Niveau ${d.niveau} — ${sem.code} (${sem.annee})`;

  const pastille = document.getElementById("dossier-rang");
  if (d.rang) {
    pastille.textContent = `Rang au ${sem.code} : ${d.rang.rang} / ${d.rang.effectif}`;
    pastille.style.display = "";
  } else {
    pastille.style.display = "none";
  }

  // Notes — une carte par unité d'enseignement (UE)
  const blocs = d.ues.map(ue => {
    const lignes = ue.matieres.map(m => {
      const cls = m.moyenne !== null && m.moyenne >= 10 ? "badge-ok" : "badge-warn";
      return `<tr>
        <td>${echapper(m.nom)}${m.code ? ` <span class="code-matiere">${echapper(m.code)}</span>` : ""}</td>
        <td>${formaterNote(m.cc)}</td>
        <td>${formaterNote(m.ex)}</td>
        <td class="avg"><span class="${cls}">${formaterNote(m.moyenne)}</span></td>
        <td>${badgeDecision(m.decision)}</td>
        <td>${echapper(m.annee) || "—"}</td>
      </tr>`;
    }).join("");

    const bilan = [];
    if (ue.elimine) bilan.push(`Moyenne : <strong>EL</strong>`);
    else if (ue.moyenne !== null) bilan.push(`Moyenne : <strong>${formaterNote(ue.moyenne)}</strong>`);
    if (ue.credits !== null) bilan.push(`Crédits acquis : <strong>${ue.credits}</strong>`);
    if (ue.decision) bilan.push(`Décision : ${badgeDecision(ue.decision)}`);

    return `
      <section class="ue-bloc">
        <header class="ue-head">
          <h4>${echapper(ue.intitule)}${ue.code ? ` <span class="code-matiere">${echapper(ue.code)}</span>` : ""}</h4>
          <div class="ue-bilan">${bilan.join(" · ")}</div>
        </header>
        <div class="table-scroll">
          <table class="notes-table">
            <thead>
              <tr><th>Matière</th><th>CC</th><th>Examen</th><th>Moyenne</th><th>Décision</th><th>Année</th></tr>
            </thead>
            <tbody>${lignes}</tbody>
          </table>
        </div>
      </section>`;
  }).join("");

  document.getElementById("panel-notes").innerHTML = `
    <h3>${sem.code} — ${echapper(sem.annee)}</h3>
    ${blocs}
    <p class="hint legende-notes">V : validé · VC : validé par compensation · NV : non validé · EL : éliminé · CC : contrôle continu · Notes sur 20.</p>`;

  // PV — uniquement celui du semestre sélectionné
  const pvContainer = document.getElementById("panel-pv");
  if (d.pv && d.pv.disponible) {
    const lien = d.pv.url;
    pvContainer.innerHTML = `
      <div class="pv-list">
        <div class="pv-item">
          <div>
            <strong>PV — ${sem.code}, ${echapper(sem.annee)}</strong>
            <div class="meta">Paru le ${echapper(d.pv.dateParution)}</div>
          </div>
          <a href="${echapper(lien)}" class="dl">Télécharger le PDF ↓</a>
        </div>
      </div>`;
  } else {
    pvContainer.innerHTML = `<p class="hint">Le PV de ${sem.code} n'est pas encore disponible.</p>`;
  }

  // Évolution du rang — seulement si des classements existent
  const evoContainer = document.getElementById("panel-evolution");
  const ongletEvo = document.querySelector('.tab-btn[data-tab="panel-evolution"]');
  if (d.evolutionRang && d.evolutionRang.length) {
    ongletEvo.style.display = "";
    const maxRang = Math.max(...d.evolutionRang.map(e => e.rang)) + 2;
    const barres = d.evolutionRang.map(e => {
      const hauteur = Math.max(10, 100 - (e.rang / maxRang) * 100);
      const estSelectionne = e.periode === sem.code;
      return `
        <div class="evo-bar">
          <span class="rank-val">${e.rang}<sup>e</sup></span>
          <div class="bar" style="height:${hauteur}%; ${estSelectionne ? "outline:3px solid var(--brass-500); outline-offset:2px;" : ""}"></div>
          <span class="rank-label">${echapper(e.periode)}</span>
        </div>`;
    }).join("");
    evoContainer.innerHTML = `
      <div class="evo-panel">
        <h3>Évolution du rang au fil de la formation</h3>
        <p style="color:var(--ink-600); font-size:0.9rem;">Le semestre consulté (${sem.code}) est encadré en doré.</p>
        <div class="evo-bars">${barres}</div>
      </div>`;
  } else {
    ongletEvo.style.display = "none";
    evoContainer.innerHTML = "";
    if (ongletEvo.classList.contains("active")) {
      document.querySelector('.tab-btn[data-tab="panel-notes"]').click();
    }
  }
}

/* ---------- Cours en ligne (cours-en-ligne.html) ---------- */
function initCoursEnLigne() {
  const form = document.getElementById("form-code-acces");
  if (!form) return;

  const listeContainer = document.getElementById("liste-seances");
  if (listeContainer && typeof ENSTMO_DB !== "undefined") {
    listeContainer.innerHTML = ENSTMO_DB.coursEnLigne.map(c => `
      <div class="session-item">
        <div>
          <strong>${c.matiere}</strong>
          <div class="meta" style="color:var(--ink-600); font-size:0.85rem;">${c.enseignant}${c.horaire ? " — " + c.horaire : ""}</div>
        </div>
        <span class="status ${c.statut === "live" ? "live" : "planned"}">${c.statut === "live" ? "En direct" : "À venir"}</span>
      </div>`).join("");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const code = document.getElementById("code-input").value.trim().toUpperCase();
    const errorBox = document.getElementById("code-error");
    const cours = ENSTMO_DB.coursEnLigne.find(c => c.code.toUpperCase() === code);

    if (!cours) {
      errorBox.textContent = "Code d'accès invalide ou séance introuvable. Vérifiez le code communiqué par l'enseignant.";
      errorBox.classList.add("show");
      return;
    }
    if (cours.statut !== "live") {
      errorBox.textContent = `Cette séance n'a pas encore commencé. Horaire prévu : ${cours.horaire}.`;
      errorBox.classList.add("show");
      return;
    }
    errorBox.classList.remove("show");
    document.getElementById("classroom").classList.add("show");
    document.getElementById("classroom-title").textContent = cours.matiere;
    document.getElementById("classroom-teacher").textContent = cours.enseignant;
    document.getElementById("classroom-frame").src = cours.salle;
    document.getElementById("classroom").scrollIntoView({ behavior: "smooth" });
  });
}


/* ---------- Diaporamas : hero de l'accueil + boîtes latérales des autres pages ---------- */
function initCarousel() {
  document.querySelectorAll("#hero-carousel, .side-carousel").forEach(setupCarousel);
}

function setupCarousel(root) {
  const slides = Array.from(root.querySelectorAll(".slide")); // les images absentes ont été retirées
  const dotsBox = root.querySelector(".carousel-dots");
  const fallback = root.querySelector(".carousel-fallback");
  const estLateral = root.classList.contains("side-carousel");

  if (slides.length === 0) {
    // aucune image : l'accueil garde son illustration, les boîtes latérales disparaissent
    if (estLateral) root.style.display = "none";
    return;
  }
  if (fallback) fallback.style.display = "none";

  let index = 0;
  let timer = null;
  const DELAI = 4500; // ms entre deux images

  // Boîte latérale : photo entière (contain) si son format s'éloigne de celui de la boîte, sinon plein cadre
  function ajusterFormats() {
    if (!estLateral) return;
    const boite = root.clientWidth / root.clientHeight;
    slides.forEach(img => {
      const ratio = img.naturalWidth / img.naturalHeight;
      img.classList.toggle("fit", Math.abs(ratio - boite) > 0.08);
    });
  }
  function fondFlou() {
    if (estLateral) root.style.setProperty("--bg", `url("${slides[index].src}")`); // .src = URL complète (le CSS résout les URL relatives depuis css/)
  }
  ajusterFormats();
  window.addEventListener("resize", ajusterFormats);

  dotsBox.innerHTML = "";
  const dots = slides.map((_, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", `Afficher l'image ${i + 1}`);
    b.addEventListener("click", () => { aller(i); relancer(); });
    dotsBox.appendChild(b);
    return b;
  });

  function aller(nouveau) {
    if (nouveau === index && slides[index].classList.contains("active")) return;
    const ancien = slides[index];
    ancien.classList.remove("active");
    ancien.classList.add("leaving");
    setTimeout(() => ancien.classList.remove("leaving"), 1100);

    index = nouveau;
    slides[index].classList.add("active");
    dots.forEach((d, i) => d.classList.toggle("active", i === index));
    fondFlou();
  }

  function suivant() { aller((index + 1) % slides.length); }
  function relancer() {
    clearInterval(timer);
    if (slides.length > 1) timer = setInterval(suivant, DELAI);
  }

  // Première image
  slides[0].classList.add("active");
  dots[0].classList.add("active");
  fondFlou();
  relancer();

  // Pause quand la souris est sur le diaporama
  root.addEventListener("mouseenter", () => clearInterval(timer));
  root.addEventListener("mouseleave", relancer);

  // Glissement au doigt sur téléphone
  let departX = null;
  root.addEventListener("touchstart", (e) => { departX = e.touches[0].clientX; }, { passive: true });
  root.addEventListener("touchend", (e) => {
    if (departX === null) return;
    const delta = e.changedTouches[0].clientX - departX;
    if (Math.abs(delta) > 40) {
      aller(delta < 0 ? (index + 1) % slides.length : (index - 1 + slides.length) % slides.length);
      relancer();
    }
    departX = null;
  }, { passive: true });
}
