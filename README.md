# Fast-Study — ENSTMO Campus

Site statique (HTML/CSS/JS) publié avec **GitHub Pages**.

- `index.html`, `etudiant.html`, `actualites.html`, `cours-en-ligne.html`, `bibliotheque.html` : les pages
- `css/`, `js/`, `img/`, `livres/` : styles, scripts, images
- `donnees/` : les notes des étudiants, **chiffrées** (générées, ne pas modifier à la main)
- `outils/convertir_notes.py` : transforme les fichiers Excel de PV en fichiers du dossier `donnees/`
- `notes-sources/` : (sur votre ordinateur seulement) les fichiers Excel — jamais publiés

## Mettre à jour les notes
1. Placez le fichier Excel dans `notes-sources/` (ex. `Niv1_sem2_STMO_page1.xlsx`).
2. Windows : double-cliquez sur `MISE-A-JOUR-NOTES.bat` — ou : `pip install -r outils/requirements.txt` puis `python outils/convertir_notes.py`.
3. Envoyez le dossier `donnees/` sur GitHub (voir le guide PDF).

## Tester sur son ordinateur
Double-cliquez sur `index.html`, ou lancez `python -m http.server 8000` puis ouvrez http://localhost:8000.
