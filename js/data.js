/**
 * data.js
 * ------------------------------------------------------------
 * Ce fichier simule la base de données pour la démonstration.
 * En production, AUCUNE donnée ne doit rester ici : chaque
 * fonction ci-dessous doit être remplacée par un appel fetch()
 * vers une API (PHP, Node/Express, Django...) connectée à une
 * vraie base de données (MySQL/PostgreSQL). Voir le fichier
 * README-BASE-DE-DONNEES.md à la racine du projet pour le schéma
 * complet et des exemples de requêtes.
 * ------------------------------------------------------------
 */

const ENSTMO_DB = {
  etudiants: [
    {
      matricule: "STMO23-0142",
      nom: "NGONO",
      prenom: "Etienne",
      filiere: "STMO",
      niveau: "Licence 2",
      rangActuel: 4,
      effectifClasse: 58,
      semestres: [
        {
          code: "S3",
          annee: "2024-2025",
          rang: 7,
          matieres: [
            { nom: "Mathématiques appliquées", cc: 13.5, sn: 12.0, coeff: 4 },
            { nom: "Résistance des matériaux", cc: 11.0, sn: 13.0, coeff: 3 },
            { nom: "Thermochimie", cc: 14.0, sn: 15.5, coeff: 2 },
            { nom: "Électrotechnique", cc: 10.5, sn: 11.0, coeff: 3 },
            { nom: "Programmation", cc: 16.0, sn: 17.0, coeff: 2 },
          ],
          pv: { disponible: true, url: "#", dateParution: "12 février 2025" }
        },
        {
          code: "S4",
          annee: "2024-2025",
          rang: 4,
          matieres: [
            { nom: "Statistiques", cc: 15.0, sn: 14.0, coeff: 3 },
            { nom: "Économie maritime", cc: 12.0, sn: 13.5, coeff: 2 },
            { nom: "Matériaux composites", cc: 13.0, sn: 12.5, coeff: 3 },
            { nom: "Entrepreneuriat", cc: 17.0, sn: 16.0, coeff: 1 },
            { nom: "Électricité industrielle", cc: 11.5, sn: 12.0, coeff: 3 },
          ],
          pv: { disponible: true, url: "#", dateParution: "3 juillet 2025" }
        }
      ],
      evolutionRang: [
        { periode: "S1", rang: 15 },
        { periode: "S2", rang: 11 },
        { periode: "S3", rang: 7 },
        { periode: "S4", rang: 4 },
      ]
    },
    {
      matricule: "STMO22-0087",
      nom: "MBALLA",
      prenom: "Florinda",
      filiere: "STMO",
      niveau: "Licence 3",
      rangActuel: 2,
      effectifClasse: 51,
      semestres: [
        {
          code: "S5",
          annee: "2024-2025",
          rang: 3,
          matieres: [
            { nom: "Hydrodynamique", cc: 15.5, sn: 16.0, coeff: 4 },
            { nom: "Construction navale", cc: 14.0, sn: 13.5, coeff: 4 },
            { nom: "Mathématiques", cc: 12.5, sn: 13.0, coeff: 3 },
          ],
          pv: { disponible: true, url: "#", dateParution: "20 janvier 2025" }
        }
      ],
      evolutionRang: [
        { periode: "S3", rang: 6 },
        { periode: "S4", rang: 3 },
        { periode: "S5", rang: 2 },
      ]
    }
  ],

  actualites: [
    {
      titre: "Ouverture des inscriptions pour le stage en entreprise portuaire",
      date: "2026-09-18",
      categorie: "Scolarité",
      image: "img/img4.jpg",
      extrait: "Les étudiants de Licence 3 peuvent déposer leur dossier de stage auprès du service des stages avant le 10 octobre.",
      lien: "actualites.html",
    },
    {
      titre: "Publication des PV du second semestre",
      date: "2026-09-15",
      categorie: "Résultats",
      image: "img/img1.jpg",
      extrait: "Les procès-verbaux d'examens du semestre S4 sont désormais consultables depuis votre espace étudiant.",
      lien: "etudiant.html",
    },
    {
      titre: "Conférence : transition énergétique dans le transport maritime",
      date: "2026-09-10",
      categorie: "Vie de campus",
      image: "img/img5.jpg",
      extrait: "Amphithéâtre A, jeudi à 14h, en présence d'anciens diplômés de l'ENSTMO travaillant dans le secteur portuaire.",
      lien: "actualites.html",
    },
    {
      titre: "Maintenance du portail étudiant le 28 septembre",
      date: "2026-09-08",
      categorie: "Administration",
      image: "img/img6.jpg",
      extrait: "Le portail sera indisponible de 22h à 00h pour une mise à jour des serveurs.",
      lien: "actualites.html",
    },
    {
      titre: "Calendrier des soutenances de projet de fin d'études",
      date: "2026-09-02",
      categorie: "Scolarité",
      image: "img/img3.jpg",
      extrait: "Le planning des soutenances par filière est affiché au secrétariat et sur le portail.",
      lien: "actualites.html",
    },
    {
      titre: "Rentrée académique 2026-2027 : dates à retenir",
      date: "2026-08-25",
      categorie: "Administration",
      image: "img/img2.jpg",
      extrait: "Reprise des cours le 1er octobre pour tous les niveaux. Journée d'accueil des nouveaux étudiants le 29 septembre.",
      lien: "actualites.html",
    },
  ],

  // Codes d'accès valides pour les séances de cours en ligne (démonstration)
  coursEnLigne: [
    {
      code: "NAV-204-TU",
      matiere: "Navigation maritime — Travaux dirigés",
      enseignant: "Dr. Suysa",
      statut: "live",
      salle: "https://meet.jit.si/ENSTMO-NAV204-Demo"
    },
    {
      code: "THC-110-CM",
      matiere: "Thermochimie — Cours magistral",
      enseignant: "Pr. Ayessi",
      statut: "planifie",
      horaire: "Jeudi 24 septembre, 10h00"
    },
    {
      code: "PROG-301-TP",
      matiere: "Programmation — Travaux pratiques",
      enseignant: "Dr. Dwona",
      statut: "planifie",
      horaire: "Vendredi 25 septembre, 8h00"
    }
  ]
};
