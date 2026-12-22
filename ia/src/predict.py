"""Estime le prix d'une voiture avec le modèle 80/20 (v2.2)."""
import hashlib
import json
from datetime import date
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from cleaning import RACINE, apply_mapping
from confidence import niveau

VERSION = "80_20"
FICHIER_MODELE = RACINE / f"models/ridge_{VERSION}.joblib"
META = json.loads((RACINE / "models/metadata.json").read_text(encoding="utf-8"))


def verifier_empreinte(chemin: Path, attendue: str) -> None:
    """joblib exécute du code en lisant le fichier : on vérifie son SHA-256 AVANT de le charger."""
    trouvee = hashlib.sha256(chemin.read_bytes()).hexdigest()
    if trouvee != attendue:
        raise RuntimeError(f"{chemin.name} a changé (SHA-256 {trouvee}) : modèle refusé")


verifier_empreinte(FICHIER_MODELE, META["model_sha256"])
MODELE = joblib.load(FICHIER_MODELE)
INFOS = json.loads((RACINE / f"models/ridge_{VERSION}.json").read_text(encoding="utf-8"))
TABLE = RACINE / "data" / INFOS.get("table_noms", "name_mapping.csv")
CHOIX = {"fuel": {"Petrol", "Diesel", "Hybrid"}, "transmission": {"Manual", "Automatic"}}
PLAGE_FIABLE = (15_000, 200_000)   # hors de cette plage de prix estimé, l'API ne donne pas de prix
ANNEE_MAX_ENTRAINEMENT = META["training_year_max"]   # plus récent : confiance faible


def annee_max() -> int:
    """Seule définition de l'année la plus récente acceptée : l'année en cours + 1 (millésime suivant)."""
    return date.today().year + 1


def bornes() -> dict[str, tuple[int, int]]:
    """Domaine accepté. Recalculé à chaque appel : le 1er janvier, l'année suivante devient valable sans redémarrage."""
    return {"year": (1970, annee_max()), "mileage_km": (0, 1_000_000), "fiscal_power": (3, 25)}


def estimer(brand, model, year, mileage_km=None, fuel=None, transmission=None, fiscal_power=None):
    """Prix estimé, fourchette à 80 % et confiance. Les champs facultatifs peuvent être vides."""
    v = {"year": year, "mileage_km": mileage_km, "fiscal_power": fiscal_power,
         "fuel": fuel, "transmission": transmission}
    if not brand or not model or year is None:
        raise ValueError("marque, modèle et année sont obligatoires")
    b = bornes()
    for c, (bas, haut) in b.items():
        if v[c] is not None and not bas <= v[c] <= haut:
            raise ValueError(f"{c} doit être entre {bas} et {haut}")
    for c, permis in CHOIX.items():
        if v[c] is not None and v[c] not in permis:
            raise ValueError(f"{c} doit être parmi {sorted(permis)}")
    x = pd.DataFrame([{"brand": str(brand), "model": str(model), **v}])
    x = x.astype({c: float for c in b}).astype({c: "str" for c in CHOIX})
    x = apply_mapping(x, TABLE)                            # même écriture des noms qu'à l'entraînement
    nom = x["brand_model"].iloc[0]
    prix = float(MODELE.predict(x[INFOS["colonnes"]])[0])     # colonnes passées par leur nom
    n = INFOS["annonces_par_modele"].get(nom, 0)
    conf = str(niveau(n, prix, year, np.nan if mileage_km is None else mileage_km,
                      np.nan if fiscal_power is None else fiscal_power, ANNEE_MAX_ENTRAINEMENT))
    bas, haut = INFOS["fourchettes_80"][conf]
    arrondi = lambda t: int(round(t, -2))
    return {"voiture": nom, "prix_estime": arrondi(prix), "fourchette": [arrondi(prix * bas), arrondi(prix * haut)],
            "confiance": conf, "annonces_du_modele": n,
            "dans_la_plage": PLAGE_FIABLE[0] <= prix <= PLAGE_FIABLE[1]}


if __name__ == "__main__":
    for a in [("kia", "RIO", 2018, 120000, "Petrol", "Manual", 5), ("Hyundai", "I 10", 2020, 60000, "Petrol", "Manual", 5),
              ("Volkswagen", "Golf 7", 2016), ("Renault", "19", 1995, 300000, "Diesel", "Manual", 6),
              ("Mercedes-Benz", "CLA", 2021, 50000, "Petrol", "Automatic", 8), ("audi", "q2", 2021, 60000, "Petrol", "Automatic", 8),
              ("Porsche", "Cayenne", 2021, 30000, "Hybrid", "Automatic", 18), ("Tesla", "X", 2022, 20000)]:
        print(estimer(*a))
