"""
Lecture d'un fichier Excel de PV (procès-verbal) envoyé par la cellule
informatique de l'école.

Ce module ne dépend PAS de Django : il lit seulement le fichier et renvoie
des dictionnaires Python. La commande `importer_notes` s'en sert ensuite
pour remplir la base de données.

FORMAT ATTENDU (celui du fichier « Niv1_sem2_STMO_page1.xlsx ») :

  Ligne 1 : N° | NOMS ET PRENOMS | MATRICULE | titres des matières et des UE
  Ligne 2 :  (colonnes fusionnées) | nom de chaque colonne
  Ligne 3+: un étudiant par ligne

  Chaque MATIÈRE occupe 5 colonnes, toujours dans cet ordre :
        CC | EX | MOY | DECISION | ANNEE
  Chaque SYNTHÈSE D'UE occupe 3 colonnes :
        MOY | CA | DECISION
  La synthèse d'une UE vient juste après les matières qui la composent.
  Le titre (ligne 1) se termine par le code entre parenthèses :
        "ALGEBRE 2 (STM-1212)"   ou   "SYNTHESE UE - MATHEMATIQUES 2 (STM-121)"

Le lecteur se base sur les NOMS de colonnes de la ligne 2, pas sur leur
position : le nombre de matières peut donc changer d'un semestre à l'autre.
"""

import re
import unicodedata
from collections import Counter

import openpyxl


class ErreurFormat(Exception):
    """Le fichier ne respecte pas la structure attendue (message en français)."""


DECISIONS_CONNUES = {"V", "VC", "NV"}
ORDRE_MATIERE = ["CC", "EX", "MOY", "DECISION", "ANNEE"]
ORDRE_UE = ["MOY", "CA", "DECISION"]


def _norm(texte):
    """Majuscules, sans accents ni espaces superflus (pour comparer les en-têtes)."""
    if texte is None:
        return ""
    t = unicodedata.normalize("NFD", str(texte))
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", t).strip().upper()


def _lettres_colonne(index):
    """0 -> A, 25 -> Z, 26 -> AA ... (pour des messages d'erreur lisibles)."""
    n, s = index + 1, ""
    while n:
        n, r = divmod(n - 1, 26)
        s = chr(65 + r) + s
    return s


def _titre_et_code(titre):
    """'ALGEBRE 2 (STM-1212)' -> ('ALGEBRE 2', 'STM-1212')."""
    titre = re.sub(r"\s+", " ", str(titre or "")).strip()
    m = re.search(r"\(([A-Za-z]{2,}-?\d+[A-Za-z]*)\)\s*$", titre)
    if not m:
        return titre, ""
    return titre[: m.start()].strip(), m.group(1).upper()


def _nombre(valeur, avertir, lieu):
    """Convertit une cellule en note /20. Renvoie None si vide ou invalide."""
    if valeur is None or (isinstance(valeur, str) and not valeur.strip()):
        return None
    if isinstance(valeur, (int, float)):
        nombre = float(valeur)
    else:
        try:
            nombre = float(str(valeur).strip().replace(",", "."))
        except ValueError:
            avertir(f"{lieu} : « {valeur} » n'est pas une note (ignorée).")
            return None
    if not 0 <= nombre <= 20:
        avertir(f"{lieu} : la note {nombre} n'est pas comprise entre 0 et 20 (ignorée).")
        return None
    return round(nombre, 2)


def _texte(valeur):
    if valeur is None:
        return ""
    return str(valeur).strip().upper()


def _trouver_entetes(ws):
    """Repère la ligne d'en-tête et les colonnes N°, NOMS ET PRENOMS, MATRICULE."""
    for ligne in range(1, 11):
        cellules = {_norm(ws.cell(ligne, c).value): c for c in range(1, ws.max_column + 1)}
        if "MATRICULE" in cellules:
            col_matricule = cellules["MATRICULE"]
            col_nom = next((c for n, c in cellules.items() if n.startswith("NOM")), None)
            if col_nom is None:
                raise ErreurFormat("Colonne « NOMS ET PRENOMS » introuvable dans l'en-tête.")
            return ligne, col_nom, col_matricule
    raise ErreurFormat("Colonne « MATRICULE » introuvable dans les 10 premières lignes.")


def _titre_au_dessus(ws, ligne, colonne):
    """Titre de la ligne 1 qui couvre cette colonne (cellules fusionnées : valeur à gauche)."""
    c = colonne
    while c >= 1:
        v = ws.cell(ligne, c).value
        if v not in (None, ""):
            return v
        c -= 1
    return ""


def _lire_structure(ws, ligne1, premiere_col):
    """Découpe l'en-tête en blocs « matière » et « UE »."""
    ligne2 = ligne1 + 1
    etiquettes = {c: _norm(ws.cell(ligne2, c).value) for c in range(premiere_col, ws.max_column + 1)}
    colonnes = sorted(c for c, e in etiquettes.items() if e)
    blocs, i = [], 0
    while i < len(colonnes):
        c = colonnes[i]
        e = etiquettes[c]
        if e == "CC":
            attendu, genre = ORDRE_MATIERE, "matiere"
        elif e == "MOY":
            attendu, genre = ORDRE_UE, "ue"
        else:
            raise ErreurFormat(
                f"Colonne {_lettres_colonne(c - 1)} : « {ws.cell(ligne2, c).value} » est inattendue. "
                "Une matière doit commencer par CC (CC, EX, MOY, DECISION, ANNEE) "
                "et une synthèse d'UE par MOY (MOY, CA, DECISION)."
            )
        trouve = [etiquettes.get(c + k) for k in range(len(attendu))]
        if trouve != attendu:
            raise ErreurFormat(
                f"Colonnes {_lettres_colonne(c - 1)} à {_lettres_colonne(c - 1 + len(attendu) - 1)} : "
                f"j'attendais {', '.join(attendu)} mais j'ai trouvé "
                f"{', '.join(str(t or 'vide') for t in trouve)}."
            )
        titre, code = _titre_et_code(_titre_au_dessus(ws, ligne1, c))
        if not code:
            raise ErreurFormat(
                f"Colonne {_lettres_colonne(c - 1)} : le titre « {titre} » doit se terminer par "
                "un code entre parenthèses, par exemple (STM-1212)."
            )
        blocs.append({"genre": genre, "colonne": c, "titre": titre, "code": code})
        i += len(attendu)
    if not any(b["genre"] == "matiere" for b in blocs):
        raise ErreurFormat("Aucune matière trouvée (colonnes CC / EX / MOY / DECISION / ANNEE).")
    return blocs


def lire_pv(chemin):
    """
    Lit un fichier Excel de PV et renvoie :
      {
        "etudiants": [ {numero, nom, matricule, ues: [ {code, intitule, moyenne,
                         elimine, credits, decision, matieres: [ {code, intitule,
                         cc, ex, moyenne, decision, annee} ]} ]} ],
        "avertissements": [ "texte", ... ],
        "annee_majoritaire": "2025-2026" ou None,
        "matieres": nombre de matières détectées,
      }
    Lève ErreurFormat si la structure n'est pas reconnue.
    """
    try:
        classeur = openpyxl.load_workbook(chemin, data_only=True)
    except Exception as e:  # fichier corrompu, mauvais format...
        raise ErreurFormat(f"Impossible d'ouvrir le fichier Excel : {e}")

    avertissements = []
    etudiants, vus = [], {}
    annees = Counter()
    nb_matieres = 0

    for ws in classeur.worksheets:
        try:
            ligne1, col_nom, col_matricule = _trouver_entetes(ws)
        except ErreurFormat:
            if len(classeur.worksheets) > 1:
                avertissements.append(f"Feuille « {ws.title} » ignorée (pas d'en-tête reconnu).")
                continue
            raise
        premiere_col = max(col_nom, col_matricule) + 1
        blocs = _lire_structure(ws, ligne1, premiere_col)
        nb_matieres = max(nb_matieres, sum(1 for b in blocs if b["genre"] == "matiere"))

        for r in range(ligne1 + 2, ws.max_row + 1):
            matricule = re.sub(r"\s+", "", _texte(ws.cell(r, col_matricule).value))
            nom = re.sub(r"\s+", " ", str(ws.cell(r, col_nom).value or "")).strip()
            if not matricule:
                if nom:
                    avertissements.append(f"Ligne {r} ({nom}) : matricule vide, ligne ignorée.")
                continue
            if not nom:
                avertissements.append(f"Ligne {r} ({matricule}) : nom vide, ligne ignorée.")
                continue

            ues, matieres_en_attente = [], []
            for b in blocs:
                c = b["colonne"]
                if b["genre"] == "matiere":
                    lieu = f"Ligne {r} ({matricule}), {b['code']}"
                    annee = _texte(ws.cell(r, c + 4).value)
                    if annee:
                        annees[annee] += 1
                    matieres_en_attente.append({
                        "code": b["code"],
                        "intitule": b["titre"],
                        "cc": _nombre(ws.cell(r, c).value, avertissements.append, lieu + " CC"),
                        "ex": _nombre(ws.cell(r, c + 1).value, avertissements.append, lieu + " EX"),
                        "moyenne": _nombre(ws.cell(r, c + 2).value, avertissements.append, lieu + " MOY"),
                        "decision": _texte(ws.cell(r, c + 3).value),
                        "annee": annee,
                    })
                else:  # synthèse d'UE : elle ferme le groupe de matières précédent
                    brut = ws.cell(r, c).value
                    elimine = isinstance(brut, str) and _norm(brut) == "EL"
                    lieu = f"Ligne {r} ({matricule}), {b['code']}"
                    credits = ws.cell(r, c + 1).value
                    try:
                        credits = int(credits) if credits not in (None, "") else None
                    except (TypeError, ValueError):
                        avertissements.append(f"{lieu} : crédits « {credits} » invalides (ignorés).")
                        credits = None
                    ues.append({
                        "code": b["code"],
                        "intitule": re.sub(r"^SYNTHESE UE\s*-?\s*", "", b["titre"], flags=re.I).strip(),
                        "moyenne": None if elimine else _nombre(brut, avertissements.append, lieu + " MOY"),
                        "elimine": elimine,
                        "credits": credits,
                        "decision": _texte(ws.cell(r, c + 2).value),
                        "matieres": matieres_en_attente,
                    })
                    matieres_en_attente = []
            if matieres_en_attente:  # matières sans synthèse d'UE à la fin du tableau
                ues.append({"code": "", "intitule": "Autres matières", "moyenne": None,
                            "elimine": False, "credits": None, "decision": "",
                            "matieres": matieres_en_attente})

            for ue in ues:
                for champ in [ue["decision"]] + [m["decision"] for m in ue["matieres"]]:
                    if champ and champ not in DECISIONS_CONNUES:
                        avertissements.append(
                            f"Ligne {r} ({matricule}) : décision inconnue « {champ} » (conservée telle quelle).")

            fiche = {"numero": ws.cell(r, 1).value, "nom": nom, "matricule": matricule, "ues": ues}
            if matricule in vus:
                avertissements.append(f"Matricule {matricule} présent plusieurs fois : la dernière ligne est gardée.")
                etudiants[vus[matricule]] = fiche
            else:
                vus[matricule] = len(etudiants)
                etudiants.append(fiche)

    if not etudiants:
        raise ErreurFormat("Aucun étudiant trouvé : vérifiez que les lignes commencent sous l'en-tête.")

    annee = None
    if annees:
        debut = annees.most_common(1)[0][0]  # ex. "25/26"
        m = re.fullmatch(r"(\d{2})/(\d{2})", debut)
        annee = f"20{m.group(1)}-20{m.group(2)}" if m else None

    return {
        "etudiants": etudiants,
        "avertissements": list(dict.fromkeys(avertissements)),  # sans doublons, même ordre
        "annee_majoritaire": annee,
        "matieres": nb_matieres,
    }


def niveau_semestre_depuis_nom(nom_fichier):
    """
    'Niv1_sem2_STMO_page1.xlsx' -> (1, 'S2').
    Les semestres sont numérotés sur toute la formation : niveau 1 = S1/S2,
    niveau 2 = S3/S4, etc. (comme dans js/main.js). Renvoie (None, None) si le
    nom du fichier ne suit pas le modèle NivX_semY.
    """
    m = re.search(r"niv(?:eau)?\s*_?(\d)\D+sem(?:estre)?\s*_?(\d)", nom_fichier, re.I)
    if not m:
        return None, None
    niveau, sem = int(m.group(1)), int(m.group(2))
    if sem not in (1, 2):
        return None, None
    return niveau, f"S{2 * (niveau - 1) + sem}"
