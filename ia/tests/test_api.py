"""Tests de l'API. Lancer depuis le dossier ia/ : python -m pytest -q"""
import os

CLE_TEST = "cle-de-test-" + "x" * 32
os.environ["AUTOPRIX_API_KEY"] = CLE_TEST   # avant d'importer l'API, qui lit la clé au démarrage

import joblib  # noqa: E402
import pandas as pd  # noqa: E402
import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from api.main import META, RACINE, app, lire_cle, verifier_sklearn  # noqa: E402
from predict import annee_max, bornes, verifier_empreinte  # noqa: E402

client = TestClient(app, headers={"X-API-Key": CLE_TEST})
CLIO = {"brand": "Renault", "model": "Clio", "year": 2018, "mileage_km": 120000,
        "fuel": "Petrol", "transmission": "Manual", "fiscal_power": 5}


def predire(**changements):
    reponse = client.post("/predict", json={**CLIO, **changements})
    assert reponse.status_code == 200, reponse.text
    return reponse.json()


def test_health():
    assert client.get("/health").json() == {"status": "ok", "model_version": "2.2"}


def test_metadata():
    m = client.get("/metadata").json()
    assert "Clio" in m["brands"]["Renault"]
    assert m["bounds"]["fiscal_power"] == {"min": 3, "max": 25}
    assert m["bounds"]["year"]["max"] == annee_max()
    assert m["badge_threshold_pct"] == META["badge_threshold_pct"]
    assert m["price_range"] == {"min": 15_000, "max": 200_000}
    assert m["low_confidence"]["year_after"] == META["training_year_max"]
    assert {"version", "mae", "rmse", "r2", "median_error_pct", "n_test"} <= m["model"].keys()


def test_prix_plausible():
    r = predire()
    assert r["available"] and 25_000 < r["estimated_price"] < 65_000
    assert r["estimated_price"] % 100 == 0
    assert (r["reason"], r["confidence"], r["confidence_reason"]) == (None, "normale", None)


def test_plus_ancienne_moins_chere():
    assert predire(year=2012)["estimated_price"] < predire(year=2020)["estimated_price"]


def test_plus_de_km_moins_chere():
    assert predire(mileage_km=250000)["estimated_price"] < predire(mileage_km=50000)["estimated_price"]


def test_meme_prix_que_le_modele_direct():
    modele = joblib.load(RACINE / "models/ridge_80_20.joblib")
    direct = modele.predict(pd.DataFrame([{**CLIO, "brand_model": "Renault | Clio"}]))[0]
    assert predire()["estimated_price"] == round(direct, -2)


@pytest.mark.parametrize("changements, raison", [
    ({"fuel": "Electric"}, "unsupported_fuel"),
    ({"transmission": "Autre"}, "unsupported_transmission"),
    ({"brand": "Marque inventée"}, "unknown_brand"),
    ({"model": "Modèle inventé"}, "unknown_model"),
    ({"fiscal_power": 40}, "out_of_range_fiscal_power"),
    ({"year": 1950}, "out_of_range_year"),
    ({"mileage_km": 1_500_000}, "out_of_range_mileage"),
    ({"brand": "Porsche", "model": "Cayenne", "year": 2021, "mileage_km": 30000, "fuel": "Hybrid",
      "transmission": "Automatic", "fiscal_power": 18}, "out_of_range_price"),   # prix estimé > 200 000 TND
])
def test_hors_domaine(changements, raison):
    r = predire(**changements)
    assert not r["available"] and r["reason"] == raison
    assert r["estimated_price"] is None and r["confidence"] is None


@pytest.mark.parametrize("changements, raison", [
    ({"brand": "Renault", "model": "Twingo"}, "rare_model"),
    ({"year": 2002, "mileage_km": 400000, "fiscal_power": 4}, "low_price"),
    ({"brand": "Mercedes-Benz", "model": "Classe E", "year": 2000, "mileage_km": 200000,
      "fiscal_power": 12}, "old_car"),
    ({"brand": "Mercedes-Benz", "model": "Classe C", "year": 2021, "mileage_km": 40000,
      "transmission": "Automatic", "fiscal_power": 9}, "high_price"),
])
def test_confiance_faible(changements, raison):
    r = predire(**changements)
    assert r["available"] and r["estimated_price"] > 0
    assert (r["confidence"], r["confidence_reason"]) == ("faible", raison)


def test_voiture_plus_recente_que_les_donnees():
    annee = META["training_year_max"] + 1
    if annee > annee_max():
        pytest.skip("cette année n'est pas encore acceptée")
    r = predire(year=annee, mileage_km=5000)
    assert r["available"] and (r["confidence"], r["confidence_reason"]) == ("faible", "new_car")


def test_annee_max_identique_partout():
    assert bornes()["year"][1] == annee_max()
    assert predire(year=annee_max())["reason"] != "out_of_range_year"
    assert client.post("/predict", json={**CLIO, "year": annee_max() + 1}).status_code == 422


@pytest.mark.parametrize("changements", [
    {"year": 2050}, {"mileage_km": -5}, {"fiscal_power": 0}, {"year": "abc"},
    {"brand": "  "}, {"fuel": None}, {"km": 5},
])
def test_donnee_invalide(changements):
    assert client.post("/predict", json={**CLIO, **changements}).status_code == 422


@pytest.mark.parametrize("champ", CLIO)
def test_champ_obligatoire(champ):
    corps = {k: v for k, v in CLIO.items() if k != champ}
    assert client.post("/predict", json=corps).status_code == 422


def test_tous_les_modeles_annonces_sont_connus():
    marques = client.get("/metadata").json()["brands"]
    for marque, modeles in marques.items():
        for modele in modeles:
            assert predire(brand=marque, model=modele)["reason"] in (None, "out_of_range_price")


@pytest.mark.parametrize("entetes", [{}, {"X-API-Key": "mauvaise"}, {"X-API-Key": CLE_TEST + "x"}])
def test_cle_obligatoire(entetes):
    anonyme = TestClient(app)
    assert anonyme.post("/predict", json=CLIO, headers=entetes).status_code == 401
    assert anonyme.get("/metadata", headers=entetes).status_code == 401
    assert anonyme.get("/health").status_code == 200   # sans donnée : reste ouvert


def test_refus_sans_cle_valide(tmp_path, monkeypatch):
    monkeypatch.delenv("AUTOPRIX_API_KEY")
    with pytest.raises(RuntimeError):
        lire_cle(tmp_path / "absent.env")
    courte = tmp_path / ".env"
    courte.write_text("AUTOPRIX_API_KEY=trop-courte\n", encoding="utf-8")
    with pytest.raises(RuntimeError):
        lire_cle(courte)
    courte.write_text(f'AUTOPRIX_API_KEY="{CLE_TEST}"\n', encoding="utf-8")
    assert lire_cle(courte) == CLE_TEST


def test_refus_si_modele_modifie(tmp_path):
    faux = tmp_path / "modele.joblib"
    faux.write_bytes((RACINE / "models/ridge_80_20.joblib").read_bytes() + b"x")
    with pytest.raises(RuntimeError):
        verifier_empreinte(faux, META["model_sha256"])
    verifier_empreinte(RACINE / "models/ridge_80_20.joblib", META["model_sha256"])


def test_refus_si_autre_version_de_sklearn():
    with pytest.raises(RuntimeError):
        verifier_sklearn("1.0.0", META["sklearn_version"])


def test_pas_de_cors():
    r = client.get("/health", headers={"Origin": "http://localhost:3000"})
    assert "access-control-allow-origin" not in r.headers
