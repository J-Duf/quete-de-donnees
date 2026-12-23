# ============================================================
# charger-labo.R : charge les 3 tableaux du laboratoire FICTIF dans R
# (donnees inventees : aucune mesure reelle, aucune personne reelle)
# ============================================================
# MODE D'EMPLOI
#   1) Mets ce fichier et les 3 fichiers labo-*.csv dans le MEME dossier.
#   2) Dans RStudio : menu Session > Set Working Directory > To Source File Location
#      (ou Choose Directory... si tu as ouvert un autre fichier).
#   3) Dans la console, tape :   source(file = "charger-labo.R")
#   Aucun package a installer : ce script n'utilise que R de base.

# ---- RUBRIQUE 1 : ou sont les fichiers ? ----
dossier <- getwd()      # le dossier de travail actuel ; tu peux ecrire un chemin avec des / (ex. "C:/Users/moi/labo")

# ---- RUBRIQUE 2 : lire les 3 fichiers CSV ----
# read.csv avec tous ses reglages ecrits : fichier, entete, separateur, decimale, codage, valeurs manquantes
chercheurs <- read.csv(
  file = file.path(dossier, "labo-chercheurs.csv"),
  header = TRUE,            # la 1re ligne contient les noms de colonnes
  sep = ",",                # separateur de colonnes : la virgule
  dec = ".",                # separateur decimal : le point
  quote = "\"",             # les textes peuvent etre entre guillemets
  na.strings = c("NA", ""), # une case vide ou NA = valeur manquante
  stringsAsFactors = FALSE, # les textes restent des textes
  fileEncoding = "UTF-8"    # codage du fichier
)

echantillons <- read.csv(
  file = file.path(dossier, "labo-echantillons.csv"),
  header = TRUE,            # la 1re ligne contient les noms de colonnes
  sep = ",",                # separateur de colonnes : la virgule
  dec = ".",                # separateur decimal : le point
  quote = "\"",             # les textes peuvent etre entre guillemets
  na.strings = c("NA", ""), # une case vide ou NA = valeur manquante
  stringsAsFactors = FALSE, # les textes restent des textes
  fileEncoding = "UTF-8"    # codage du fichier
)

mesures <- read.csv(
  file = file.path(dossier, "labo-mesures.csv"),
  header = TRUE,            # la 1re ligne contient les noms de colonnes
  sep = ",",                # separateur de colonnes : la virgule
  dec = ".",                # separateur decimal : le point
  quote = "\"",             # les textes peuvent etre entre guillemets
  na.strings = c("NA", ""), # une case vide ou NA = valeur manquante
  stringsAsFactors = FALSE, # les textes restent des textes
  fileEncoding = "UTF-8"    # codage du fichier
)

# ---- RUBRIQUE 3 : verifier que tout est charge ----
cat("chercheurs :", nrow(chercheurs), "lignes,", ncol(chercheurs), "colonnes\n")
cat("echantillons :", nrow(echantillons), "lignes,", ncol(echantillons), "colonnes\n")
cat("mesures :", nrow(mesures), "lignes,", ncol(mesures), "colonnes\n")
# Pour regarder un tableau :   head(x = chercheurs, n = 6)    ou    View(chercheurs)
