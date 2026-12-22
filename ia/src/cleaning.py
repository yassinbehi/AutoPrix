"""Nettoyage commun à TOUTES les sources (mon dataset, Kaggle, puis le test final).

Utilisation : clean(load_excel(chemin)) ou clean(load_voitures_csv(chemin)).
Chaque étape note le nombre de lignes restantes dans df.attrs["log"].
"""
import re
import unicodedata
from pathlib import Path

import pandas as pd

RACINE = Path(__file__).resolve().parents[1]
TABLE_NOMS = RACINE / "data" / "name_mapping.csv"

CIBLES = ["brand", "model", "year", "mileage_km", "fuel",
          "transmission", "fiscal_power", "price_tnd"]
VARIABLES = CIBLES[:-1]                       # les 7 variables, sans le prix
EXTRAS = ["source", "ad_id", "pub_date"]      # vides si la source ne les a pas
SORTIE = CIBLES + ["brand_model"] + EXTRAS

# Règles d'unités de voitures.csv, décidées le 18/12/2026 (choix 1B, 2B, 3A)
PRIX_MIN, PRIX_MAX = 3_000, 600_000           # hors bornes : annonce retirée
KM_AMBIGU = (10, 500)                         # sans doute des milliers : vidé
CV_MIN, CV_MAX = 3, 25                        # hors bornes : annonce retirée
ANNEE_MIN, ANNEE_MAX = 1970, 2026
KM_MIN, KM_MAX = 10, 1_000_000                # jusqu'à 10 km ou plus d'1 million : vidé
ETATS_EXCLUS = ["Non dédouanné", "Pièces manquantes", "RS"]   # prix non comparables


def cle(texte):
    """Clé de comparaison : sans accents, casse, espaces ni tirets (« I 10 » -> « i10 »)."""
    t = unicodedata.normalize("NFKD", str(texte)).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9+]", "", t.lower())


def _note(df, etape):
    df.attrs.setdefault("log", []).append((etape, len(df)))
    return df


def _garde(df, masque, etape):
    log = list(df.attrs.get("log", []))
    df = df[masque].copy()
    df.attrs["log"] = log
    return _note(df, etape)


# ---------- 1. Lecture : chaque source est ramenée aux mêmes colonnes ----------

def load_excel(chemin, source="mon_dataset"):
    """Mon dataset. « Price flag » (calculé avec le prix) et « Age » ne sont jamais lus."""
    brut = pd.read_excel(chemin)
    df = brut.rename(columns={
        "Brand": "brand", "Model": "model", "Year": "year",
        "Mileage (km)": "mileage_km", "Fuel": "fuel",
        "Transmission": "transmission", "Fiscal power (CV)": "fiscal_power",
        "Price (TND)": "price_tnd", "Condition": "condition"})
    df = df[CIBLES + ["condition"]].copy()
    df["source"], df["ad_id"], df["pub_date"] = source, None, None
    return _note(df, "lecture")


def load_voitures_csv(chemin, source="kaggle"):
    """voitures.csv : traduction des libellés + règles d'unités propres à ce fichier."""
    brut = pd.read_csv(chemin)
    df = pd.DataFrame({
        "brand": brut["marque"], "model": brut["modele"],
        "year": pd.to_numeric(brut["annee"], errors="coerce"),
        "mileage_km": brut["kilometrage"],
        "fuel": brut["carburant"].replace({
            "Essence": "Petrol", "Electrique": "Electric", "Hybride": "Hybrid",
            "Hybride essence": "Hybrid (petrol)", "Hybride Diesel": "Hybrid (diesel)"}),
        "transmission": brut["boite"].replace(
            {"Manuelle": "Manual", "Automatique": "Automatic"}),
        "fiscal_power": pd.to_numeric(brut["puissance_fiscale"], errors="coerce"),
        "price_tnd": brut["prix"], "source": source, "ad_id": None,
        "pub_date": brut["date_publication"].str[:10]})
    _note(df, "lecture")

    # 1B : kilométrage sans doute en milliers -> vidé (aucune conversion)
    df.loc[df["mileage_km"].between(*KM_AMBIGU), "mileage_km"] = float("nan")
    # Kilométrage impossible (erreur de saisie) -> vidé, l'annonce est gardée
    df.loc[(df["mileage_km"] <= KM_MIN) | (df["mileage_km"] > KM_MAX), "mileage_km"] = float("nan")
    # 3A : « Nouveau » gardé seulement si année <= 2024 ET kilométrage >= 1 000
    nouveau = brut["etat"].eq("Nouveau")
    occasion = (df["year"] <= 2024) & (df["mileage_km"] >= 1000)
    df["condition"] = "Used"
    df.loc[nouveau & ~occasion, "condition"] = "New"

    # 1B : prix hors bornes (0, 1, « 43 », 55111111...) -> annonce retirée
    df = _garde(df, df["price_tnd"].isna() | df["price_tnd"].between(PRIX_MIN, PRIX_MAX),
                f"prix entre {PRIX_MIN} et {PRIX_MAX} TND")
    # 2B : puissance hors 3-25 CV (souvent des ch) -> retirée ; une puissance vide est gardée
    df = _garde(df, brut.loc[df.index, "puissance_fiscale"].isna()
                | df["fiscal_power"].between(CV_MIN, CV_MAX),
                f"puissance entre {CV_MIN} et {CV_MAX} CV (ou vide)")
    df = _garde(df, df["year"].between(ANNEE_MIN, ANNEE_MAX), "année valide")
    df = _garde(df, df["brand"].notna() & df["model"].notna() & (df["brand"] != "Autres"),
                "marque et modèle renseignés")
    return _garde(df, ~brut.loc[df.index, "etat"].isin(ETATS_EXCLUS),
                  "états non comparables retirés (non dédouané, pièces manquantes, RS)")


# ---------- 2. Nettoyage commun ----------

def corrige_point(marque, modele):
    """« Kia.Rio » -> « Rio », « G.5 » (MG) -> « 5 ».
    Renvoie None si le texte avant le point désigne une autre marque."""
    if "." not in modele:
        return modele.strip()
    avant, apres = modele.split(".", 1)
    return apres.strip() if cle(avant) and cle(marque).endswith(cle(avant)) else None


def fix_names(df):
    """Noms « Marque.Modèle », marque Rover, marque AC. Utilisé aussi pour créer la table."""
    df = df.copy()
    df["model"] = [corrige_point(b, m) for b, m in zip(df["brand"], df["model"].astype(str))]
    df = _garde(df, df["model"].notna(), "nom « Marque.Modèle » corrigé")
    # Rover -> Land Rover, sauf un vrai modèle Rover (ex. « Serie 400 »), retiré
    rover = df["brand"].map(cle).eq("rover")
    vrai_land_rover = df["model"].map(cle).str.startswith(("rangerover", "defender",
                                                           "freelander", "discovery"))
    df.loc[rover & vrai_land_rover, "brand"] = "Land Rover"
    df = _garde(df, ~rover | vrai_land_rover, "Rover fusionnée dans Land Rover")
    return _garde(df, df["brand"].map(cle) != "ac", "marque AC retirée")


def apply_mapping(df, table=TABLE_NOMS):
    """Remplace marque et modèle par leur forme canonique, lue dans le CSV relisible."""
    t = pd.read_csv(table, dtype=str, keep_default_na=False)
    noms = {(cle(b), cle(m)): (cb, cm) for b, m, cb, cm in
            zip(t["brand_source"], t["model_source"], t["brand"], t["model"])}
    marques = {cle(b): b for b in t["brand"]}
    df = df.copy()
    paires, inconnus = [], []
    for b, m in zip(df["brand"], df["model"]):
        trouve = noms.get((cle(b), cle(m)))
        if trouve is None:      # nom jamais vu : gardé tel quel et signalé
            inconnus.append(f"{b} | {m}")
            trouve = (marques.get(cle(b), str(b).strip()), str(m).strip())
        paires.append(trouve)
    df["brand"], df["model"] = [p[0] for p in paires], [p[1] for p in paires]
    df["brand_model"] = df["brand"] + " | " + df["model"]
    df.attrs["inconnus"] = sorted(set(inconnus))
    return df


def drop_exact_duplicates(df):
    """Mêmes 7 variables ET même prix dans une même source : une seule ligne gardée."""
    return _garde(df, ~df.duplicated(CIBLES), "doublons exacts retirés")


def clean(df):
    """Nettoyage complet. Aucune imputation, aucune valeur extrême supprimée ici."""
    df = _garde(df, df["price_tnd"].notna(), "prix présent")
    df = _garde(df, df["condition"].eq("Used"), "occasion seulement")
    df = _garde(df, df["fuel"] != "Electric", "électriques retirées")
    df["fuel"] = df["fuel"].replace({"Hybrid (petrol)": "Hybrid", "Hybrid (diesel)": "Hybrid"})
    df = fix_names(df)
    df = apply_mapping(df)
    df = drop_exact_duplicates(df)
    df.attrs["lignes_source"] = list(df.index)     # pour retrouver les lignes d'origine
    return df[SORTIE].reset_index(drop=True)
