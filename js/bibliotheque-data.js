/**
 * bibliotheque-data.js
 * ------------------------------------------------------------
 * Catalogue de la bibliothèque Fast-Study.
 *
 * POUR AJOUTER UN LIVRE : copiez un bloc { ... } dans la liste
 * "livres" ci-dessous et remplissez-le.
 *
 *   titre    : titre de l'ouvrage
 *   auteur   : auteur(s)
 *   domaine  : l'identifiant d'un domaine de la liste "domaines"
 *   niveau   : "L1", "L2", "L3" ou "Tous"
 *   langue   : "Français" ou "Anglais"
 *   resume   : une phrase de description
 *   fichier  : chemin d'un PDF placé dans le dossier livres/
 *              (ex. "livres/rdm/cours-rdm.pdf") → bouton « Télécharger »
 *   lien     : OU adresse d'une page web / d'un PDF en ligne
 *              → bouton « Accéder au livre »
 *   (si ni fichier ni lien : le livre s'affiche « Bientôt disponible »)
 *
 * Exemple de livre local (à copier) :
 *   {
 *     titre: "Résistance des matériaux — cours et exercices",
 *     auteur: "Nom de l'auteur",
 *     domaine: "rdm", niveau: "L2", langue: "Français",
 *     resume: "Cours complet avec exercices corrigés.",
 *     fichier: "livres/rdm/resistance-des-materiaux.pdf"
 *   },
 *
 * Attention aux droits d'auteur : ne mettez en ligne que des
 * ouvrages libres de droits, dont l'auteur a autorisé la diffusion,
 * ou vos propres cours.
 * ------------------------------------------------------------
 */

const BIBLIOTHEQUE = {
  domaines: [
    { id: "physique",        nom: "Physique" },
    { id: "chimie",          nom: "Chimie" },
    { id: "meca-point",      nom: "Mécanique du point" },
    { id: "meca-solide",     nom: "Mécanique du solide" },
    { id: "rdm",             nom: "RDM" },
    { id: "materiaux",       nom: "Matériaux" },
    { id: "mathematiques",   nom: "Mathématiques" },
    { id: "thermodynamique", nom: "Thermodynamique" },
    { id: "electricite",     nom: "Électricité" },
    { id: "informatique",    nom: "Informatique" }
  ],

  livres: [
    // ---------- Physique ----------
    {
      titre: "University Physics — Volume 1 (mécanique, ondes, thermodynamique)",
      auteur: "OpenStax",
      domaine: "physique", niveau: "L1", langue: "Anglais",
      resume: "Manuel universitaire libre : cinématique, dynamique, énergie, oscillations, ondes.",
      lien: "https://openstax.org/details/books/university-physics-volume-1"
    },
    {
      titre: "University Physics — Volume 2 (thermodynamique, électricité, magnétisme)",
      auteur: "OpenStax",
      domaine: "physique", niveau: "L1", langue: "Anglais",
      resume: "Électrostatique, circuits, champ magnétique, induction, optique.",
      lien: "https://openstax.org/details/books/university-physics-volume-2"
    },
    {
      titre: "University Physics — Volume 3 (optique et physique moderne)",
      auteur: "OpenStax",
      domaine: "physique", niveau: "L2", langue: "Anglais",
      resume: "Optique ondulatoire, relativité, introduction à la physique quantique.",
      lien: "https://openstax.org/details/books/university-physics-volume-3"
    },

    // ---------- Chimie ----------
    {
      titre: "Chemistry 2e",
      auteur: "OpenStax",
      domaine: "chimie", niveau: "L1", langue: "Anglais",
      resume: "Chimie générale : structure de la matière, réactions, équilibres, thermochimie, électrochimie.",
      lien: "https://openstax.org/details/books/chemistry-2e"
    },
    {
      titre: "Bibliothèque de chimie LibreTexts",
      auteur: "LibreTexts",
      domaine: "chimie", niveau: "Tous", langue: "Anglais",
      resume: "Collection de manuels libres en chimie générale, organique, physique et analytique.",
      lien: "https://chem.libretexts.org/"
    },

    // ---------- Mécanique du solide / RDM / Matériaux ----------
    {
      titre: "Bibliothèque d'ingénierie LibreTexts",
      auteur: "LibreTexts",
      domaine: "meca-solide", niveau: "Tous", langue: "Anglais",
      resume: "Cours libres de mécanique, statique, dynamique et mécanique des solides.",
      lien: "https://eng.libretexts.org/"
    },
    {
      titre: "Bibliothèque d'ingénierie LibreTexts — résistance des matériaux",
      auteur: "LibreTexts",
      domaine: "rdm", niveau: "Tous", langue: "Anglais",
      resume: "Cours libres sur les contraintes, déformations, flexion, torsion et flambement.",
      lien: "https://eng.libretexts.org/"
    },
    {
      titre: "Bibliothèque d'ingénierie LibreTexts — science des matériaux",
      auteur: "LibreTexts",
      domaine: "materiaux", niveau: "Tous", langue: "Anglais",
      resume: "Structure des métaux, céramiques, polymères et composites ; propriétés mécaniques.",
      lien: "https://eng.libretexts.org/"
    },

    // ---------- Mathématiques ----------
    {
      titre: "Calculus — Volume 1",
      auteur: "OpenStax",
      domaine: "mathematiques", niveau: "L1", langue: "Anglais",
      resume: "Limites, dérivées et applications, introduction à l'intégration.",
      lien: "https://openstax.org/details/books/calculus-volume-1"
    },
    {
      titre: "Introductory Statistics",
      auteur: "OpenStax",
      domaine: "mathematiques", niveau: "L2", langue: "Anglais",
      resume: "Statistiques descriptives, probabilités, lois usuelles, tests d'hypothèses.",
      lien: "https://openstax.org/details/books/introductory-statistics"
    },

    // ---------- Thermodynamique ----------
    {
      titre: "Bibliothèque de physique LibreTexts",
      auteur: "LibreTexts",
      domaine: "thermodynamique", niveau: "Tous", langue: "Anglais",
      resume: "Cours libres de thermodynamique et de physique statistique.",
      lien: "https://phys.libretexts.org/"
    }

    // Domaines encore vides : mécanique du point, électricité, informatique.
    // Ajoutez vos livres ci-dessus en suivant le modèle en haut du fichier.
  ]
};
