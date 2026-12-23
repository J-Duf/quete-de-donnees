# ============================================================
# charger-labo.py : charge les 3 tableaux du laboratoire FICTIF dans Python (pandas)
# (donnees inventees : aucune mesure reelle, aucune personne reelle)
# ============================================================
# MODE D'EMPLOI
#   1) Mets ce fichier et les fichiers labo-*.csv dans le MEME dossier.
#   2) Une seule fois, installe pandas :   pip install pandas
#   3) Lance le script :   python charger-labo.py     (ou ouvre-le dans VS Code / Spyder et lance-le)
#   Les tableaux existent ensuite comme objets pandas (DataFrame).

import pandas as pd          # la bibliotheque des tableaux de donnees
from pathlib import Path     # pour construire des chemins qui marchent sous Windows, Mac et Linux

# ---- RUBRIQUE 1 : ou sont les fichiers ? ----
try:
    dossier = Path(__file__).resolve().parent   # le dossier de ce script
except NameError:
    dossier = Path.cwd()                        # dans une console interactive : le dossier de travail actuel

# ---- RUBRIQUE 2 : lire les 3 fichiers CSV ----
# read_csv avec ses reglages ecrits : fichier, separateur, entete, decimale, codage, valeurs manquantes
chercheurs = pd.read_csv(
    filepath_or_buffer=dossier / "labo-chercheurs.csv",
    sep=",",                  # separateur de colonnes : la virgule
    header=0,                 # la 1re ligne contient les noms de colonnes
    decimal=".",              # separateur decimal : le point
    encoding="utf-8",         # codage du fichier
    na_values=["NA", ""],     # une case vide ou NA = valeur manquante
)

echantillons = pd.read_csv(
    filepath_or_buffer=dossier / "labo-echantillons.csv",
    sep=",",                  # separateur de colonnes : la virgule
    header=0,                 # la 1re ligne contient les noms de colonnes
    decimal=".",              # separateur decimal : le point
    encoding="utf-8",         # codage du fichier
    na_values=["NA", ""],     # une case vide ou NA = valeur manquante
)

mesures = pd.read_csv(
    filepath_or_buffer=dossier / "labo-mesures.csv",
    sep=",",                  # separateur de colonnes : la virgule
    header=0,                 # la 1re ligne contient les noms de colonnes
    decimal=".",              # separateur decimal : le point
    encoding="utf-8",         # codage du fichier
    na_values=["NA", ""],     # une case vide ou NA = valeur manquante
)

# ---- RUBRIQUE 3 : verifier que tout est charge ----
print("chercheurs :", chercheurs.shape[0], "lignes,", chercheurs.shape[1], "colonnes")
print("echantillons :", echantillons.shape[0], "lignes,", echantillons.shape[1], "colonnes")
print("mesures :", mesures.shape[0], "lignes,", mesures.shape[1], "colonnes")
# Pour regarder un tableau :   print(chercheurs.head(n=6))
