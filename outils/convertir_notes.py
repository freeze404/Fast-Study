#!/usr/bin/env python3
"""
convertir_notes.py — transforme les fichiers Excel de PV en fichiers de notes
CHIFFRÉS que le site (GitHub Pages) sait lire.

Utilisation (depuis le dossier du projet) :

    python outils/convertir_notes.py                      # lit notes-sources/*.xlsx
    python outils/convertir_notes.py chemin/Niv1_sem2_STMO_page1.xlsx
    python outils/convertir_notes.py dossier_des_excel

Le niveau et le semestre sont lus dans le NOM du fichier :
    Niv1_sem2_STMO_page1.xlsx  ->  niveau 1, semestre S2, filière STMO
Plusieurs fichiers du même semestre (page1, page2...) sont fusionnés.

RÉSULTAT : un fichier  donnees/S<n>.js  par semestre (+ donnees/index.js).
Chaque dossier d'étudiant y est chiffré (AES-256-GCM) avec une clé dérivée de
son MATRICULE (PBKDF2-SHA256). Le fichier publié sur Internet ne contient donc
ni noms, ni notes en clair : seul quelqu'un qui connaît le matricule peut lire
le dossier correspondant. Les fichiers Excel, eux, ne doivent JAMAIS être
publiés (ils sont exclus par .gitignore).
"""

import base64
import hashlib
import json
import os
import re
import secrets
import sys
import glob

# Évite un plantage d'affichage si la console Windows ne sait pas écrire ✓ ou ✗
for _flux in (sys.stdout, sys.stderr):
    try:
        _flux.reconfigure(errors="replace")
    except Exception:
        pass

HERE = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(HERE)
sys.path.insert(0, HERE)

try:
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
except ImportError:
    sys.exit("Il manque le module « cryptography ». Tapez :  pip install -r outils/requirements.txt")

try:
    from excel_pv import ErreurFormat, lire_pv, niveau_semestre_depuis_nom
except ImportError as e:
    sys.exit(f"Il manque un module ({e}). Tapez :  pip install -r outils/requirements.txt")

ITERATIONS = 150_000          # même valeur lue par le site (champ "iter" du fichier)
DOSSIER_SORTIE = os.path.join(RACINE, "donnees")


def normaliser_matricule(texte):
    """Mêmes règles que le navigateur : sans espaces, en majuscules."""
    return re.sub(r"\s+", "", str(texte or "")).upper()


def deriver(matricule, sel):
    """48 octets : 16 pour l'identifiant de recherche, 32 pour la clé AES."""
    brut = hashlib.pbkdf2_hmac("sha256", matricule.encode("utf-8"), sel, ITERATIONS, dklen=48)
    return brut[:16].hex(), brut[16:]


def b64(octets):
    return base64.b64encode(octets).decode("ascii")


def filiere_depuis_nom(nom_fichier):
    m = re.search(r"sem(?:estre)?\s*_?\d[_\- ]+([A-Za-z]+)", nom_fichier, re.I)
    return m.group(1).upper() if m else "STMO"


def lister_fichiers(arguments):
    cibles = arguments or [os.path.join(RACINE, "notes-sources")]
    fichiers = []
    for c in cibles:
        if os.path.isdir(c):
            fichiers += sorted(glob.glob(os.path.join(c, "*.xlsx")))
        elif os.path.isfile(c):
            fichiers.append(c)
        else:
            sys.exit(f"Introuvable : {c}")
    fichiers = [f for f in fichiers if not os.path.basename(f).startswith("~$")]  # fichiers temporaires Excel
    if not fichiers:
        sys.exit("Aucun fichier .xlsx trouvé. Placez vos fichiers Excel dans le dossier « notes-sources ».")
    return fichiers


def construire_dossier(fiche, niveau, code_semestre, annee, filiere):
    """Même structure que l'ancienne API (voir campus/dossier.py)."""
    ues = []
    for ue in fiche["ues"]:
        ues.append({
            "code": ue["code"],
            "intitule": ue["intitule"],
            "moyenne": ue["moyenne"],
            "elimine": ue["elimine"],
            "credits": ue["credits"],
            "decision": ue["decision"],
            "matieres": [{
                "code": m["code"], "nom": m["intitule"], "cc": m["cc"], "ex": m["ex"],
                "moyenne": m["moyenne"], "decision": m["decision"], "annee": m["annee"],
            } for m in ue["matieres"]],
        })
    return {
        "matricule": fiche["matricule"],
        "nom": fiche["nom"],
        "filiere": filiere,
        "niveau": niveau,
        "semestre": {"code": code_semestre, "annee": annee},
        "ues": ues,
        "rang": None,
        "evolutionRang": [],
        "pv": {"disponible": False, "url": "", "dateParution": ""},
    }


def main():
    fichiers = lister_fichiers(sys.argv[1:])
    semestres = {}   # "S2" -> {niveau, annee, filiere, etudiants{matricule: dossier}}
    erreurs = 0

    for chemin in fichiers:
        nom = os.path.basename(chemin)
        niveau, code = niveau_semestre_depuis_nom(nom)
        if not code:
            print(f"✗ {nom} : nom de fichier non reconnu. Utilisez le modèle Niv1_sem2_STMO_page1.xlsx.")
            erreurs += 1
            continue
        try:
            pv = lire_pv(chemin)
        except ErreurFormat as e:
            print(f"✗ {nom} : {e}")
            erreurs += 1
            continue
        annee = pv["annee_majoritaire"] or ""
        filiere = filiere_depuis_nom(nom)
        bloc = semestres.setdefault(code, {"niveau": niveau, "annee": annee, "etudiants": {}})
        for fiche in pv["etudiants"]:
            cle = normaliser_matricule(fiche["matricule"])
            if cle in bloc["etudiants"]:
                print(f"  ! Matricule en double dans {code} (ligne ignorée : la dernière version est gardée).")
            bloc["etudiants"][cle] = construire_dossier(fiche, niveau, code, annee or bloc["annee"], filiere)
        print(f"✓ {nom} : {code}, niveau {niveau}, {len(pv['etudiants'])} étudiants, "
              f"{pv['matieres']} matières, {len(pv['avertissements'])} avertissement(s).")
        for a in pv["avertissements"]:
            print(f"    ! {a}")

    if erreurs:
        sys.exit(f"\n{erreurs} fichier(s) en erreur : rien n'a été écrit. Corrigez puis relancez.")

    os.makedirs(DOSSIER_SORTIE, exist_ok=True)
    for ancien in glob.glob(os.path.join(DOSSIER_SORTIE, "S*.js")):
        os.remove(ancien)   # on repart de zéro : un semestre retiré des sources disparaît du site

    for code, bloc in sorted(semestres.items(), key=lambda kv: int(kv[0][1:])):
        sel = secrets.token_bytes(16)
        dossiers = {}
        for matricule, dossier in bloc["etudiants"].items():
            identifiant, cle = deriver(matricule, sel)
            iv = secrets.token_bytes(12)
            clair = json.dumps(dossier, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
            dossiers[identifiant] = b64(iv + AESGCM(cle).encrypt(iv, clair, None))

        # Vérification : on redéchiffre chaque dossier pour être sûr que le fichier est lisible
        for matricule, dossier in bloc["etudiants"].items():
            identifiant, cle = deriver(matricule, sel)
            brut = base64.b64decode(dossiers[identifiant])
            relu = json.loads(AESGCM(cle).decrypt(brut[:12], brut[12:], None))
            assert relu["matricule"] == dossier["matricule"], "relecture incohérente"

        charge = {"v": 1, "iter": ITERATIONS, "salt": b64(sel), "annee": bloc["annee"], "dossiers": dossiers}
        contenu = (
            "/* Fichier généré par outils/convertir_notes.py — ne pas modifier à la main. */\n"
            "window.FS_NOTES = window.FS_NOTES || {};\n"
            f'window.FS_NOTES["{code}"] = {json.dumps(charge, separators=(",", ":"))};\n'
        )
        with open(os.path.join(DOSSIER_SORTIE, f"{code}.js"), "w", encoding="utf-8") as f:
            f.write(contenu)
        print(f"→ donnees/{code}.js : {len(dossiers)} dossiers chiffrés ({len(contenu) // 1024} Ko).")

    disponibles = sorted(semestres, key=lambda c: int(c[1:]))
    with open(os.path.join(DOSSIER_SORTIE, "index.js"), "w", encoding="utf-8") as f:
        f.write("/* Liste des semestres publiés (généré). */\n"
                f"window.FS_SEMESTRES = {json.dumps(disponibles)};\n")
    print(f"\nTerminé : semestres publiés = {', '.join(disponibles)}.")
    print("Étape suivante : envoyez le dossier « donnees » sur GitHub (voir le guide PDF).")


if __name__ == "__main__":
    main()
