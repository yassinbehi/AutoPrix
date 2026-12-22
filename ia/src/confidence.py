"""Règle de confiance. N'utilise que ce qui est connu au moment de l'estimation.
Seuils fixés sur la validation croisée (docs/journal.md, partie F). L'API les publie dans /metadata."""
import numpy as np

NIVEAUX = ["haute", "moyenne", "faible"]

# Confiance faible si l'une de ces conditions est vraie
MIN_ANNONCES = 5          # moins d'annonces du même modèle à l'entraînement
PRIX_BAS = 15_000         # prix estimé en dessous (TND)
PRIX_HAUT = 100_000       # prix estimé au-dessus (TND)
ANNEE_ANCIENNE = 2000     # année inférieure ou égale

# Confiance haute si toutes ces conditions sont vraies (et kilométrage et puissance connus)
HAUTE_MIN_ANNONCES = 10
HAUTE_PRIX = (20_000, 80_000)
HAUTE_ANNEE_APRES = 2005


def niveau(n_annonces, prix_estime, annee, km, puissance, annee_max_entrainement=np.inf):
    """n_annonces = nombre d'annonces du même modèle dans l'entraînement. Accepte des tableaux.
    Une voiture plus récente que les données d'entraînement a toujours une confiance faible."""
    n, p, a = (np.asarray(v, dtype=float) for v in (n_annonces, prix_estime, annee))
    vide = np.isnan(np.asarray(km, dtype=float)) | np.isnan(np.asarray(puissance, dtype=float))
    faible = ((n < MIN_ANNONCES) | (p < PRIX_BAS) | (p > PRIX_HAUT) | (a <= ANNEE_ANCIENNE)
              | (a > annee_max_entrainement))
    haute = ((n >= HAUTE_MIN_ANNONCES) & (p >= HAUTE_PRIX[0]) & (p <= HAUTE_PRIX[1])
             & (a > HAUTE_ANNEE_APRES) & ~vide)
    return np.where(faible, "faible", np.where(haute, "haute", "moyenne"))
