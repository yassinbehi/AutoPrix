# AutoPrix : intelligence artificielle

Estime le prix d'une voiture d'occasion en Tunisie. Ce projet est indépendant du site : il expose une API, que
n'importe quelle application peut appeler.

| Dossier | Rôle |
|---|---|
| `data/` | Table des noms de marques et modèles, lue par la prédiction |
| `src/` | Prédiction (`predict.py`), nettoyage des noms, règle de confiance |
| `models/` | Modèle entraîné (Ridge, v2.2) et ses métadonnées |
| `api/` | API FastAPI |
| `tests/` | Tests de l'API |
| `reports/`, `docs/journal.md` | Résultats et choix expliqués |

Toutes les commandes se lancent depuis ce dossier. L'API lit sa clé dans `.env` (copier `.env.example`) ou dans la
variable d'environnement `AUTOPRIX_API_KEY` : 32 caractères minimum, sinon elle refuse de démarrer. Elle vérifie aussi
l'empreinte SHA-256 du modèle (`models/metadata.json`) avant de le charger.

```powershell
python -m venv .venv                                              # une seule fois
.venv\Scripts\python -m pip install -r requirements.txt           # une seule fois
.venv\Scripts\python -m uvicorn api.main:app --port 8000          # lancer l'API
.venv\Scripts\python -m pytest -q                                 # tests
```

En ligne, seul `requirements-api.txt` est installé (voir `render.yaml` à la racine).

## API

| Adresse | Rôle |
|---|---|
| `GET /health` | L'API répond, version du modèle (sans clé) |
| `GET /metadata` | Marques, modèles, bornes, règles de confiance, seuil du verdict, erreur du modèle (en-tête `X-API-Key`) |
| `POST /predict` | Prix estimé et confiance pour une voiture (en-tête `X-API-Key`) |

L'année la plus récente acceptée est l'année en cours + 1 (`annee_max()` dans `src/predict.py`). Une voiture plus
récente que les données d'entraînement (`training_year_max`) reçoit une confiance faible.

Documentation interactive : http://127.0.0.1:8000/docs

## Ce qui a été retiré

Les données d'origine et les scripts de préparation, d'entraînement et d'évaluation ont été supprimés le
22/12/2026 : le modèle ne peut plus être réentraîné à partir de ce dossier. Les résultats restent dans `reports/` et les
choix dans `docs/journal.md`. Le site garde sa propre copie des annonces de démonstration dans `web/prisma/`.
