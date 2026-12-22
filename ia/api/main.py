"""API d'estimation AutoPrix, appelée uniquement par le serveur Next.js (pas de CORS).
Lancer depuis le dossier ia/ :
    .venv/Scripts/python -m uvicorn api.main:app --port 8000
Documentation interactive : http://127.0.0.1:8000/docs

/metadata et /predict exigent l'en-tête X-API-Key, égal à AUTOPRIX_API_KEY (variable d'environnement,
sinon ligne du fichier ia/.env). Le site envoie la même valeur, lue dans web/.env (API_SECRET)."""
import hmac
import os
import sys
from pathlib import Path
from typing import Annotated, Literal

import sklearn
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator

RACINE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RACINE / "src"))
NOM_CLE = "AUTOPRIX_API_KEY"


def verifier_sklearn(installee: str, attendue: str) -> None:
    """Un modèle joblib relu par une autre version peut donner des prix faux : on refuse de démarrer."""
    if installee != attendue:
        raise RuntimeError(f"scikit-learn {installee} installé, mais le modèle a besoin de la version {attendue}")


def lire_cle(fichier: Path = RACINE / ".env") -> str:
    """Clé partagée avec le site. Sans clé d'au moins 32 caractères, l'API refuse de démarrer."""
    cle = os.environ.get(NOM_CLE, "")
    if not cle and fichier.exists():
        for ligne in fichier.read_text(encoding="utf-8").splitlines():
            nom, _, valeur = ligne.partition("=")
            if nom.strip() == NOM_CLE:
                cle = valeur.strip().strip('"')
    if len(cle) < 32:
        raise RuntimeError(f"{NOM_CLE} manque ou fait moins de 32 caractères (variable d'environnement ou ia/.env)")
    return cle


CLE = lire_cle()

import json  # noqa: E402

verifier_sklearn(sklearn.__version__, json.loads((RACINE / "models/metadata.json").read_text("utf-8"))["sklearn_version"])

# Charge le modèle une seule fois, après avoir vérifié son empreinte SHA-256
import confidence as C  # noqa: E402
from predict import ANNEE_MAX_ENTRAINEMENT, CHOIX, INFOS, META, PLAGE_FIABLE, annee_max, bornes, estimer  # noqa: E402

if INFOS["version"] != META["version"]:
    raise RuntimeError("metadata.json ne correspond pas au modèle")

# Marques et modèles connus : {"Kia": ["Picanto", "Rio", ...], ...}
MARQUES: dict[str, list[str]] = {}
for nom in sorted(INFOS["annonces_par_modele"], key=str.casefold):
    marque, modele = nom.split(" | ", 1)
    MARQUES.setdefault(marque, []).append(modele)

app = FastAPI(title="AutoPrix", version=META["version"])


def exiger_cle(x_api_key: Annotated[str | None, Header()] = None) -> None:
    # compare_digest : même durée de comparaison, quelle que soit la clé reçue
    if x_api_key is None or not hmac.compare_digest(x_api_key.encode(), CLE.encode()):
        raise HTTPException(status_code=401, detail="clé d'API absente ou incorrecte")


class Voiture(BaseModel):
    """Les 7 champs sont obligatoires. Une valeur absurde est refusée (422)."""
    model_config = ConfigDict(extra="forbid", strict=True, str_strip_whitespace=True)
    brand: str = Field(min_length=1, max_length=50)
    model: str = Field(min_length=1, max_length=50)
    year: int = Field(ge=1900)
    mileage_km: int = Field(ge=0)
    fuel: str = Field(min_length=1, max_length=30)
    transmission: str = Field(min_length=1, max_length=30)
    fiscal_power: int = Field(ge=1)

    @field_validator("year")
    @classmethod
    def pas_dans_le_futur(cls, annee: int) -> int:
        # Même maximum que bornes()["year"] : une seule définition, annee_max()
        if annee > annee_max():
            raise ValueError(f"année après {annee_max()}")
        return annee


Raison = Literal["unsupported_fuel", "unknown_brand", "unknown_model", "unsupported_transmission",
                 "out_of_range_year", "out_of_range_mileage", "out_of_range_fiscal_power", "out_of_range_price"]
RaisonConfiance = Literal["low_price", "rare_model", "high_price", "old_car", "new_car"]
HORS_BORNES: dict[str, Raison] = {"year": "out_of_range_year", "mileage_km": "out_of_range_mileage",
                                  "fiscal_power": "out_of_range_fiscal_power"}


class Estimation(BaseModel):
    available: bool
    estimated_price: int | None = None
    reason: Raison | None = None
    confidence: Literal["normale", "faible"] | None = None
    confidence_reason: RaisonConfiance | None = None
    model_version: str = META["version"]
    badge_threshold_pct: float = META["badge_threshold_pct"]


def indisponible(raison: Raison) -> Estimation:
    return Estimation(available=False, reason=raison)


@app.get("/health")
def health():
    return {"status": "ok", "model_version": META["version"]}


@app.get("/metadata", dependencies=[Depends(exiger_cle)])
def metadata():
    return {
        "brands": MARQUES,
        "fuels": ["Petrol", "Diesel", "Hybrid"],
        "unsupported_fuels": ["Electric"],   # peut être publié sur le site, mais sans estimation
        "transmissions": ["Manual", "Automatic"],
        "bounds": {champ: {"min": bas, "max": haut} for champ, (bas, haut) in bornes().items()},
        "price_range": {"min": PLAGE_FIABLE[0], "max": PLAGE_FIABLE[1]},
        "low_confidence": {"min_ads": C.MIN_ANNONCES, "price_below": C.PRIX_BAS, "price_above": C.PRIX_HAUT,
                           "year_at_most": C.ANNEE_ANCIENNE, "year_after": ANNEE_MAX_ENTRAINEMENT},
        "badge_threshold_pct": META["badge_threshold_pct"],
        "model": {"version": META["version"], "algorithm": META["algorithm"],
                  "trained_at": META["trained_at"], "n_test": META["n_test"], **META["metrics"]},
    }


@app.post("/predict", dependencies=[Depends(exiger_cle)])
def predict(v: Voiture) -> Estimation:
    # 1. Hors du domaine du modèle : pas de prix
    if v.fuel not in CHOIX["fuel"]:
        return indisponible("unsupported_fuel")
    if v.transmission not in CHOIX["transmission"]:
        return indisponible("unsupported_transmission")
    for champ, (bas, haut) in bornes().items():
        if not bas <= getattr(v, champ) <= haut:
            return indisponible(HORS_BORNES[champ])

    r = estimer(**v.model_dump())
    n, prix = r["annonces_du_modele"], r["prix_estime"]
    if n == 0:
        marque = r["voiture"].split(" | ", 1)[0]
        return indisponible("unknown_model" if marque in MARQUES else "unknown_brand")
    trop_bas = not r["dans_la_plage"] and prix <= PLAGE_FIABLE[0]
    if not r["dans_la_plage"] and not trop_bas:   # au-dessus de la plage fiable
        return indisponible("out_of_range_price")

    # 2. Confiance : règle de src/confidence.py ; « haute » et « moyenne » deviennent « normale »
    if r["confiance"] != "faible":
        return Estimation(available=True, estimated_price=prix, confidence="normale")
    if n < C.MIN_ANNONCES:
        raison = "rare_model"
    elif trop_bas:
        raison = "low_price"
    elif v.year <= C.ANNEE_ANCIENNE:
        raison = "old_car"
    elif v.year > ANNEE_MAX_ENTRAINEMENT:
        raison = "new_car"
    else:
        raison = "high_price"   # au-dessus de C.PRIX_HAUT
    return Estimation(available=True, estimated_price=prix, confidence="faible", confidence_reason=raison)
