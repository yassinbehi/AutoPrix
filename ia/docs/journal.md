# Journal AutoPrix v2.0

## Leçons de la v1.0

_Écrit le 18/12/2026, avant toute analyse des données et tout modèle de la v2.0._

| Erreur en v1.0 | Mesure en v2.0 |
|---|---|
| Le jeu de test a été regardé deux fois | Test final gelé, utilisé une seule fois, à la fin |
| Prix incohérents découverts tard : avec le Gradient Boosting, 100 % des voitures testées voyaient leur prix monter avec le kilométrage ou baisser avec l'année à un moment (jusqu'à 24 000 TND d'écart) | Cohérence des prix testée dès la comparaison des modèles, comme critère obligatoire |
| Noms mal collectés (« Kia.Rio », « G.5 » pour MG 5, marque « Rover » issue de « Land R\|over ») | Correction systématique dans un module de nettoyage unique |
| Noms homonymes entre marques (MG/Mazda « 3 » et « 5 », Audi/Chery « A1 », « A3 », « A5 », GMC/Mahindra « Hover ») | Clé unique « marque \| modèle » |
| Bug d'ordre des colonnes à la prédiction | Colonnes toujours passées par leur nom |
| Choix du modèle sur la MAE seule | Critères multiples fixés à l'avance |
| Badges peu fiables : environ 30 % d'erreur sous 15 000 TND, environ 20 % pour les modèles rares | Règle de confiance prévue dès le départ |
| Origine des données mal documentée | Source, date et licence documentées dès le début |

Repère v1.0 (HistGradientBoosting monotone, 2 749 annonces) : MAE de validation croisée 9 379 TND, R² 0,73, erreur relative médiane environ 12 %. 64 % des couples marque/modèle avaient moins de 5 annonces.

## Critères de choix du modèle, fixés à l'avance

_Écrit le 18/12/2026, avant toute analyse des données et tout modèle de la v2.0._

1. **Obligatoire** : 0 % d'incohérence de prix (le prix ne baisse jamais quand l'année augmente, ne monte jamais quand le kilométrage augmente).
2. **Principal** : la MAE de validation croisée la plus basse.
3. **Départage** : si l'écart entre deux modèles est plus petit que l'écart-type entre plis, on prend le plus simple.
4. **À surveiller** : l'erreur sur les modèles rares et sous 15 000 TND.

## Origine des données

| | Mon dataset | Kaggle |
|---|---|---|
| Fichier | `data_sources/tunisia_used_cars_readable.xlsx` | `data_sources/voitures.csv` |
| Site d'origine | non documenté | non documenté |
| Dates de collecte | non documenté | non documenté |
| Page (lien) | sans objet | non documenté |
| Licence | non documenté | non documentée |

Origine laissée de côté sur décision de l'équipe le 18/12/2026. C'est une limite à assumer devant le jury.

## Partie C : règle du test final (écrite le 18/12/2026, avant l'arrivée des annonces)

Les nouvelles annonces sont encore en cours de collecte. `data/final_test/` reste vide. À leur arrivée :

1. elles seront nettoyées avec `src/cleaning.py`, le même module que les données d'entraînement ;
2. toute annonce déjà présente dans les données d'entraînement sera retirée **du test**, jamais des données d'entraînement :
   - même `ad_id`,
   - ou mêmes 7 variables et même prix,
   - ou mêmes 7 variables avec un prix différent (annonce republiée) ;
3. elles serviront **une seule fois**, à l'évaluation finale ;
4. aucun choix fait avant leur arrivée (modèle, réglages, seuils) ne sera modifié après les avoir vues.

## Partie B : inspection et nettoyage

**Constat sur `voitures.csv`** : unités mélangées. 1 150 prix entre 10 et 500 et environ 1 490 kilométrages entre 10 et 500 (sans doute des milliers), des prix factices (0, 1, 1234, 55111111), 201 puissances au-dessus de 25 (sans doute des chevaux réels) et 192 sous 3.

| Décision | Choix | Justification |
|---|---|---|
| 1B : prix et kilométrages ambigus | prix hors de 3 000 à 600 000 TND : annonce retirée ; kilométrage de 10 à 500 : vidé | aucune conversion supposée à défendre |
| 2B : puissance hors de 3 à 25 CV | annonce retirée (puissance vide : gardée) | pas de conversion fiable de ch en CV |
| 3A : état « Nouveau » du CSV | gardé si année <= 2024 et kilométrage >= 1 000 | libellé souvent utilisé pour de vraies occasions |
| États « Non dédouanné », « Pièces manquantes », « RS » | retirés | prix non comparables ; sens de « RS » supposé (régime suspensif), non confirmé |
| Kilométrage jusqu'à 10 km ou plus de 1 000 000 (CSV) | vidé, annonce gardée | erreur de saisie |
| Année, marque ou modèle absents, marque « Autres » (CSV) | annonce retirée | la clé « marque \| modèle » ou l'année serait inutilisable |
| Doublons exacts dans une même source | une seule ligne gardée | étape ajoutée ; redonne les 2 749 lignes de la v1.0 |
| Nom à point désignant une autre marque (ex. « Hummer.H2 » chez Volkswagen) | annonce retirée | marque et modèle se contredisent |

Ces règles d'unités ne s'appliquent qu'au CSV. `Price flag` (calculé avec le prix) et l'âge ne sont jamais lus.

Noms : `data/name_mapping.csv` contient 483 noms, 75 corrections d'écriture et 5 alias.

| Source | Lues | Nettoyées |
|---|---|---|
| Mon dataset | 2 815 | 2 749 |
| Kaggle | 6 914 | 2 804 |

## Partie D : fusion

- **Doublons entre sources** : 19 annonces Kaggle retirées (même prix) et 21 (prix différent). Mon dataset n'a pas de date : son annonce est donc gardée. 15 paires au prix différent avec une variable vide sont gardées, faute de preuve.
- **Écart de prix** : médiane +1,1 % sur 308 couples (modèle, année), sous le seuil de 5 % : fusion directe. La moyenne (+7,8 %) est tirée par quelques prix Kaggle mal saisis (zéro en trop, 123456).
- **Résultat** : `data/processed/cars_v2.csv`, 5 513 annonces (2 749 + 2 764).

| | v1.0 | Mon dataset v2.0 | Après fusion |
|---|---|---|---|
| Annonces | 2 749 | 2 749 | 5 513 |
| Couples | - | 362 | 430 |
| Couples rares (< 5) | 64 % | 61,9 % | 52,1 % |
| Annonces d'un modèle rare | - | 16,3 % | 8,0 % |

67 des 224 couples rares sont devenus fréquents ; 67 nouveaux couples rares sont arrivés avec Kaggle. Détail : `reports/rapport_fusion.md`.

## Partie D bis : annonces retirées avant la comparaison des modèles

_Chiffres qui remplacent ceux de la partie D. Règles fixées le 18/12/2026, avant tout modèle, dans `src/filter_ads.py`._

La règle « ne supprimer aucune valeur extrême » est remplacée, pour les données d'entraînement seulement, par des règles chiffrées identiques pour les deux sources :

| Motif | Retirées |
|---|---|
| Republication : mêmes 7 variables (mon dataset gardé d'abord, sinon la plus récente) | 87 |
| Prix factice (11111, 12345, 123456, 9999...) | 34 |
| Prix < 0,4 ou > 2,5 fois la médiane du même modèle à +-2 ans (au moins 4 comparables) | 31 |
| Kilométrage <= 2 000 pour une année <= 2023 | 26 |
| Prix < 0,2 ou > 5 fois la médiane de la marque à +-2 ans (si pas assez de comparables du modèle) | 9 |
| Plus de 60 000 km par an | 9 |
| Kilométrage factice (123456, 999999...) | 7 |
| **Total** | **203** |

S'y ajoutent 4 annonces Kaggle déjà présentes dans mon dataset, reconnues grâce au kilométrage brut × 1000.

| | Avant | Après |
|---|---|---|
| Annonces dans `cars_v2.csv` | 5 513 | **5 306** (2 692 + 2 614) |
| Écart de prix moyen entre sources | +7,6 % | +3,0 % |
| Écart de prix médian | +1,1 % | +1,2 % |
| Couples / couples rares | 430 / 52,1 % | 426 / 52,3 % |
| Couples rares devenus fréquents | 67 | 64 |

Les seuils ont été ajustés en relisant les annonces retirées (le seuil « marque » est passé de 4 à 5 pour garder des voitures chères plausibles), jamais en regardant un résultat de modèle. **Ce filtre ne s'applique pas au test final.**

## Limites connues

- Origine, dates et licence des deux sources non documentées.
- Le filtre utilise le prix et toutes les données avant la validation croisée : la MAE de validation croisée sera un peu optimiste. Le test final, non filtré, pourra donc donner une erreur plus élevée.
- Quelques vraies voitures rares et chères ont pu être retirées (ex. Chevrolet Silverado 2020), et quelques prix faux peuvent rester sous les seuils.
- 1B retire beaucoup d'annonces Kaggle ; il reste 10,5 % de kilométrages et 7,6 % de puissances vides.
- Certains modèles sont mal choisis par les vendeurs (Mahindra KUV100 et XUV300 classées « Hover »).
- 130 valeurs extrêmes plausibles restent, listées dans `reports/valeurs_extremes.csv`.

## Partie E : protocole de comparaison des modèles

_Écrit le 18/12/2026 à 13:32, avant le premier résultat._

- **Données** : `data/processed/cars_v2.csv` (5 306 annonces). Le test final n'est pas utilisé.
- **Validation** : 5 plis mélangés (graine 42), identiques pour tous les modèles. Les réglages sont choisis par une validation interne à 3 plis, dans la partie entraînement de chaque pli (validation croisée imbriquée) : le pli de mesure ne sert jamais à régler.
- **Cible** : logarithme du prix pour Ridge et les deux modèles d'arbres ; les erreurs sont mesurées en TND.
- **Préparation, dans le Pipeline** : médiane + indicateur de valeur vide pour les nombres ; catégorie « vide » pour carburant et boîte ; noms encodés en colonnes 0/1 pour Ridge (modèles de moins de 5 annonces regroupés), par TargetEncoder pour les arbres. Colonnes passées par leur nom.
- **Ordre de simplicité** : 1. médiane par modèle ; 2. Ridge ; 3. Random Forest contraint ; 4. HistGradientBoosting contraint.
- **Réglages essayés** : Ridge alpha 0,3 / 1 / 3 / 10 ; Random Forest min_samples_leaf 1 / 2 / 5 et max_features 0,5 / 1,0 (300 arbres) ; HistGradientBoosting learning_rate 0,05 / 0,1 et max_leaf_nodes 15 / 31 (300 itérations).
- **Cohérence** : pour chaque voiture, hors entraînement, prix recalculé pour les années 1980 à 2026 et pour 0 à 500 000 km (pas de 5 000). Une voiture est incohérente si un prix évolue dans le mauvais sens de plus de 0,01 TND.
- **Critère 3, précision** : l'écart-type est celui de la MAE entre plis du modèle qui a la MAE la plus basse. On prend le modèle le plus simple dont l'écart avec lui est inférieur à cet écart-type.
- **Modèle rare** : moins de 5 annonces dans la partie entraînement du pli.

## Partie E : résultats

| | Médiane par modèle | **Ridge** | Random Forest contraint | HistGradientBoosting contraint |
|---|---|---|---|---|
| MAE (TND) | 13 996 ± 1 069 | **7 622 ± 328** | 8 666 ± 494 | 8 238 ± 549 |
| R² | 0,44 | **0,80** | 0,76 | 0,78 |
| Erreur relative médiane | 20,0 % | **11,0 %** | 13,2 % | 12,1 % |
| Voitures incohérentes | 0 % | 0 % | 0 % | 0 % |
| MAE, modèles rares (627 annonces) | 20 525 | 13 305 | 12 924 | **12 060** |
| MAE, sous 15 000 TND (279 annonces) | 11 030 | 3 984 | 4 048 | **3 753** |

**Application des critères** : 1. les quatre modèles sont admis ; 2. Ridge a la MAE la plus basse ; 3. le seul modèle plus simple (médiane) est trop loin. **Modèle retenu : Ridge.**

### Pourquoi un modèle linéaire gagne (diagnostics faits après les résultats, sans effet sur le choix)

- **Encodage des noms** : c'est l'essentiel. Avec les noms en colonnes 0/1 comme Ridge, HistGradientBoosting (learning_rate 0,1, 600 itérations) passe à 7 741 ± 376. L'écart avec Ridge (119 TND) est alors inférieur à l'écart-type : les deux sont à égalité et le critère 3 donnerait encore Ridge. Random Forest n'y gagne rien (9 242).
- **Grille** : d'autres réglages avec l'encodage du protocole restent entre 8 167 et 8 581 TND.
- **Fuite** : en gardant dans un même pli les annonces de mêmes modèle, année, puissance et prix, Ridge obtient 7 567. Pas de signe de fuite par quasi-doublons.
- **Sens des effets** (Ridge) : +1 an = +5,3 % de prix ; +10 000 km = -0,74 %.

### Limites

- **Voitures chères sous-estimées** : erreur moyenne de 26 239 TND entre 100 000 et 200 000 TND (biais -18 197), et de 105 003 au-dessus de 200 000 TND (27 annonces, biais -102 798).
- **Modèles rares** : erreur relative médiane de 21,4 %, et 27,8 % sous 15 000 TND. La règle de confiance reste nécessaire.
- **Comparaison avec la v1.0 (9 379 TND)** : sur mes 2 749 annonces seules, sans filtre final, Ridge fait 9 438 et HistGradientBoosting 9 811. Le gain vient donc surtout des données (fusion et retrait des annonces fausses), dont une partie parce que les cas difficiles ont été retirés.

## Partie F : règle de confiance et modèle final gelé

**Règle** (`src/confidence.py`), fondée sur ce qui est connu au moment de l'estimation :

- **faible** si : moins de 5 annonces du modèle, ou prix estimé sous 15 000 ou au-dessus de 100 000 TND, ou année 2000 et avant ;
- **haute** si : au moins 10 annonces, prix estimé de 20 000 à 80 000 TND, année après 2005, kilométrage et puissance renseignés ;
- **moyenne** sinon.

Les seuils viennent de l'erreur mesurée en validation croisée (ex. environ 21 % d'erreur médiane sous 5 annonces, 10,5 % entre 10 et 19).

| Confiance | Part des annonces | Erreur médiane | À moins de 25 % du vrai prix | Fourchette à 80 % |
|---|---|---|---|---|
| haute | 53,4 % | 8,6 % | 90,2 % | -17 % à +18 % |
| moyenne | 25,1 % | 12,1 % | 82,2 % | -20 % à +29 % |
| faible | 21,6 % | 19,3 % | 61,9 % | -33 % à +50 % |

Contrôles : l'ordre des niveaux reste le même avec 3 autres découpages. Les fourchettes calculées sur une moitié des annonces couvrent 78 à 84 % de l'autre moitié, selon le niveau. Le tableau donne les fourchettes utilisées, calculées sur toutes les annonces et enregistrées dans `models/ridge_v2.json`.

**Modèle final** : Ridge (alpha = 1) entraîné sur les 5 306 annonces, 0 % d'incohérence vérifié sur toutes. Fichiers : `models/ridge_v2.joblib` et `models/ridge_v2.json` ; prédiction : `src/predict.py`.

**Gelé le 18/12/2026**, avant l'arrivée du test final. Empreinte SHA-256 du modèle : `0694e4fa6943528262965e539b7451ad95cc468d70ab124baf647098c07585e8`.

**Limites** : la règle et ses pourcentages sont réglés et mesurés sur les mêmes annonces, donc un peu optimistes. Les données viennent de vendeurs : c'est un prix demandé, pas un prix de vente. Le modèle ne se mettra pas à jour tout seul quand le marché évoluera.

## Partie G : protocole du test final

_Écrit le 18/12/2026 à 14:10, après lecture des annonces mais avant toute prédiction sur elles._

- **Source** : `data/final_test/voitures_tn_2026-12-18.csv`, 1 377 annonces d'automobile.tn, publiées du 02/12 au 18/12/2026 et collectées le 18/12/2026.
- **Modèle** : `models/ridge_v2.joblib`, gelé en partie F, vérifié par son empreinte. Rien n'est réentraîné ni réglé.
- **Retirées du test** : 9 annonces en leasing et 1 non dédouanée (prix non comparable), les électriques, 1 doublon, et 35 annonces déjà dans l'entraînement (règle de la partie C).
- **Aucun filtre sur le niveau des prix.**
- **Noms** : les variantes de carrosserie sont rattachées au nom d'entraînement (`data/name_mapping_test.csv`), les modèles vraiment nouveaux restent inconnus.
- **Hybrides** : simples, légers et rechargeables sont tous « Hybrid ».
- **Score principal** : MAE sur les annonces que `predict.py` accepte (puissance de 3 à 25 CV), modèles inconnus compris.
- **Aussi publiés, quel que soit le résultat** : score sur toutes les annonces, R², erreur relative médiane, biais, médiane par modèle comme repère, résultats par niveau de confiance, par tranche de prix, modèles connus ou inconnus, et couverture des fourchettes à 80 %.
- **Attendu** : erreur plus élevée qu'en validation croisée. Le prix médian est de 69 000 TND contre 40 000 à l'entraînement, et 29 % des annonces dépassent 100 000 TND contre 7 %, zone où le modèle sous-estime déjà.

## Partie G : résultat du test final (utilisé une seule fois, le 18/12/2026)

| | Validation croisée | Test final |
|---|---|---|
| Annonces | 5 306 | 1 284 |
| MAE | 7 622 TND | **15 116 TND** |
| R² | 0,80 | 0,77 |
| Erreur relative médiane | 11,0 % | **11,2 %** |
| Biais (prédit - réel) | - | -6 528 TND |
| Repère « médiane par modèle », MAE | 13 996 | 31 103 |

| Groupe (test final) | Annonces | MAE | Erreur médiane | Fourchette à 80 % : couverture |
|---|---|---|---|---|
| Confiance haute | 541 | 5 597 | 9,1 % | 82,1 % |
| Confiance moyenne | 190 | 12 434 | 10,4 % | 79,5 % |
| Confiance faible | 553 | 25 350 | 15,0 % | 85,9 % |
| Modèle connu | 1 110 | 13 131 | 10,1 % | 84,2 % |
| Modèle inconnu | 174 | 27 781 | 22,7 % | 77,6 % |
| Prix de 100 000 à 200 000 TND | 294 | 23 263 | 13,6 % | 86,7 % |
| Prix au-dessus de 200 000 TND | 70 | 75 757 | 25,4 % | 65,7 % |

Autres scores annoncés : toutes les annonces (1 304), MAE 16 016 ; sans les 20 proches de l'entraînement, MAE 15 227. Détail : `reports/test_final.csv`.

**Lecture** : la MAE en TND double parce que les voitures du test sont bien plus chères ; en pourcentage, l'erreur médiane est presque la même qu'en validation croisée. La règle de confiance et les fourchettes tiennent sur un site que le modèle n'avait pas vu.

**Faiblesse principale** : les voitures chères sont sous-estimées (biais de -14 239 TND entre 100 000 et 200 000, -72 797 au-dessus).

**Ce test est consommé.** Toute amélioration devra être mesurée sur de nouvelles annonces.

## Partie H : protocole de la v2.1 (modèle pour le site)

_Écrit le 18/12/2026 à 14:19, avant tout résultat v2.1._

- **But** : réentraîner avec les annonces du test, déjà consommé. La v2.0 et son score final restent la note officielle et ne sont pas modifiés.
- **Données** : `cars_v2.csv` + annonces automobile.tn nettoyées, puissance de 3 à 25 CV. Les règles de `src/filter_ads.py` s'appliquent aux nouvelles annonces pour l'ENTRAÎNEMENT ; celles au prix ou au kilométrage suspect restent dans la mesure. Les republications sont retirées partout.
- **Écart de prix entre sites** : même règle qu'en partie D, arrêt si l'écart médian dépasse 5 %.
- **Modèle** : inchangé (Ridge, même préparation, même grille d'alpha).
- **Comparaison** : 5 plis (graine 42), mêmes annonces mesurées. « Recette v2.0 » apprend sur les anciennes annonces des 4 autres plis, « recette v2.1 » sur toutes.
- **Adoption de la v2.1 si** : 0 % d'incohérence ; MAE plus basse sur l'ensemble et sur les annonces automobile.tn ; sur les anciennes annonces, MAE pas plus haute de plus d'un écart-type entre plis. Sinon, la v2.0 est gardée.
- **Limite** : ce score est une validation croisée, pas un test final.

## Partie H : résultats de la v2.1

Données : 6 578 annonces (5 306 anciennes + 1 272 d'automobile.tn), dont 7 nouvelles au prix ou au kilométrage suspect, mesurées mais exclues de l'entraînement. Écart de prix médian entre sites : -2,4 % (146 couples), sous le seuil de 5 %.

| Validation croisée, mêmes annonces mesurées | Annonces | MAE recette v2.0 | MAE recette v2.1 | Erreur médiane v2.0 → v2.1 |
|---|---|---|---|---|
| Ensemble | 6 578 | 9 159 | **8 701** | 10,9 % → 10,7 % |
| Anciennes annonces | 5 306 | 7 654 | **7 468** | 10,9 % → 10,8 % |
| automobile.tn | 1 272 | 15 437 | **13 841** | 11,2 % → 10,2 % |
| Modèles rares pour la v2.0 | 936 | 18 142 | **15 735** | 22,1 % → 18,3 % |
| Prix de 100 000 à 200 000 TND | 589 | 25 133 | **22 602** | 14,8 % → 13,2 % |
| Prix au-dessus de 200 000 TND | 96 | 84 322 | **77 198** | 27,6 % → 23,0 % |
| Prix sous 15 000 TND | 318 | **4 187** | 4 276 | 26,4 % → 26,9 % |

**Décision** : les quatre conditions fixées à l'avance sont remplies, la v2.1 est adoptée pour le site. Elle est entraînée sur 6 571 annonces (alpha = 1, 0 % d'incohérence) et sauvegardée dans `models/ridge_v21.joblib`. `src/predict.py` l'utilise par défaut. Les noms sont dans `data/name_mapping_v21.csv`.

| Confiance v2.1 | Part | Erreur médiane | Fourchette à 80 % |
|---|---|---|---|
| haute | 52,5 % | 8,9 % | -17 % à +18 % |
| moyenne | 23,0 % | 11,8 % | -20 % à +29 % |
| faible | 24,5 % | 16,7 % | -29 % à +45 % |

**Limites** : ces chiffres viennent d'une validation croisée, pas d'un test final. Le score officiel reste celui de la v2.0 (partie G). Les voitures de plus de 200 000 TND restent sous-estimées (biais de -72 608 TND). La v2.1 devra être mesurée sur de nouvelles annonces.

## Partie I : API d'estimation

- **Code** : `api/main.py` (FastAPI 0.168.3, uvicorn 0.58.0, ajoutés à `requirements.txt`). Elle appelle `src/predict.py` et le modèle v2.1, sans refaire aucun calcul de son côté.
- **Routes** : `GET /health`, `GET /options` (marques et modèles connus), `POST /estimate`.
- **Modèle inconnu** : aucun prix n'est renvoyé (`disponible: false`), car l'erreur médiane atteignait 22,7 % au test final.
- **Saisies refusées (code 422)** : voiture électrique, puissance hors de 3 à 25 CV, année hors de 1970 à 2026, kilométrage négatif, champ inconnu.
- **Accès navigateur** : seul `http://localhost:3000` est autorisé. L'adresse du site devra être ajoutée à la mise en ligne.
- **Tests** : `tests/test_api.py` lance la vraie API, 14 tests sur 14 réussis.
- **Limites** : pas de limite du nombre de requêtes ni d'authentification ; prévue pour un usage local pour l'instant.

## Partie J : comparaison avec un tableau de modèles externe

_Analyse seule : aucun modèle n'a été changé. Script : `src/compare_external.py`, détail : `reports/comparaison_externe.csv`._

Tableau externe : le meilleur est un SVR (RBF), MAE 11 261, MedAE 4 556, MAPE 25,9 %, -31 % par rapport à B1. Ses données et son protocole ne sont pas connus ici : la comparaison directe des MAE est donc indicative. Les tranches d'âge de B1 sont supposées (0-3, 4-6, 7-10, 11-15, 16-20, plus de 20 ans).

| Validation croisée, données v2.1 | MAE | MedAE | MAPE | vs B1 |
|---|---|---|---|---|
| B0 | 27 010 | 16 500 | 60,3 % | +83 % |
| B1 | 14 749 | 8 000 | 27,4 % | - |
| Ridge (v2.1) | 8 701 | 4 531 | 16,3 % | -41 % |
| **SVR RBF** (réglé avec le même protocole) | **7 487** | **3 775** | **14,3 %** | **-49 %** |

Ridge v2.0 au test final : MAE 15 116, MedAE 7 297, MAPE 15,8 %, -43 % par rapport à B1.

**Constat** : à données égales, le SVR bat Ridge sur les 5 plis (-14 % de MAE). Il n'avait pas été inclus dans la partie E, c'est un manque. Mais il ne respecte pas le critère 1 : 23 % des 500 voitures vérifiées ont une incohérence de prix, de 294 TND au pire. Tel quel, il serait éliminé.

## Partie K : entraînement 80/20 sur toutes les données mélangées

_Protocole écrit le 18/12/2026 à 14:57, avant le résultat._

- 6 578 annonces des trois sources, tirage 80/20 au hasard (graine 42), avec la même part de chaque source des deux côtés.
- Ridge, même préparation et même grille d'alpha, réglé seulement sur les 80 %. Les annonces suspectes d'automobile.tn sont exclues de l'entraînement, mais restent dans les 20 %.
- Le tirage 42 est le résultat annoncé. 20 autres tirages montrent seulement la part du hasard ; aucun n'est choisi.
- Le test final de la v2.0 (partie G) reste la note officielle.

**Résultat** (`reports/resultat_80_20.csv`, modèle `models/ridge_80_20.joblib`, alpha = 0,3, 0 % d'incohérence) :

| | Entraînement (5 256) | Test 20 % (1 316) | Repère médiane, test 20 % |
|---|---|---|---|
| MAE | 8 117 | **8 928** | 16 458 |
| Erreur relative médiane | 10,5 % | **10,3 %** | 18,9 % |
| R² | 0,87 | **0,79** | 0,53 |
| À moins de 25 % du prix | 84,2 % | **80,4 %** | 60,8 % |

20 autres tirages : MAE de 8 081 à 9 464 (moyenne 8 667), erreur médiane de 10,5 à 12,0 % (moyenne 11,0 %), R² de 0,82 à 0,88 (moyenne 0,84). Le tirage annoncé est donc un peu chanceux sur l'erreur médiane et malchanceux sur le R².

**Lecture** : peu d'écart entre entraînement et test, donc pas de surapprentissage marqué. Le résultat confirme la validation croisée de la v2.1 (MAE 8 701, 10,7 %). Ce test vient des mêmes sources que l'entraînement : il est plus facile que le test final de la partie G. Le site garde la v2.1, même recette entraînée sur 100 % des annonces.

## Partie L : un seul modèle gardé, le 80/20 (v2.2)

Décision du 18/12/2026 : le modèle 80/20 (`models/ridge_80_20.joblib`) devient le seul modèle du projet et celui de l'API. Les fichiers des v2.0 et v2.1 sont effacés ; leurs résultats restent dans ce journal et dans `reports/`.

- **Recréer les anciens** : `src/train_final.py` (v2.0) et `src/train_v21.py` (v2.1) redonnent des fichiers identiques, vérifié avant l'effacement.
- **Fourchettes à 80 %** : calculées sur les 80 % d'apprentissage, elles contiennent 78 à 79 % des prix des 20 % de test.
- **Score à citer** : 10,3 % d'erreur médiane sur les 20 % (environ 11 % en moyenne sur 20 autres tirages), MAE 8 928 TND, R² 0,79.
- **Test final de la partie G (11,2 %)** : il a mesuré la v2.0, même recette avec moins de données. Il ne s'applique pas au modèle 80/20, qui a appris une partie de ces annonces.
- **Contrepartie** : le modèle n'apprend pas des 20 % gardés pour le test.

## Partie M : limite de prix dans l'API

**Simulation** (`src/scenario_15_200.py`) : réentraîner seulement sur les voitures de 15 000 à 200 000 TND n'améliore la MAE que de 1 % environ à test égal (moyenne de 10 tirages : 7 717 → 7 642), et dégrade beaucoup les voitures hors plage. Le modèle 80/20 reste donc entraîné sur tous les prix.

**Décision** : l'API ne donne pas de prix si l'estimation sort de 15 000–200 000 TND (`raison: "hors_plage"`). Le modèle n'a pas changé. La plage a été choisie après avoir vu les erreurs par tranche sur ce même test : les chiffres ci-dessous sont donc un peu optimistes.

| Sur les 20 % de test (`src/evaluer_limite.py`) | Toutes les annonces | Prix donné par l'API |
|---|---|---|
| Annonces | 1 316 | 1 215 (92,3 %) |
| Erreur relative médiane | 10,3 % | 9,7 % |
| MAE | 8 928 | 8 054 |
| À moins de 25 % du prix | 80,4 % | 82,7 % |

- 101 annonces sans prix : 29 de modèle inconnu et 72 hors plage (57 estimées sous 15 000, 15 au-dessus de 200 000).
- **Limite** : 24 des 83 voitures réellement hors plage reçoivent quand même un prix, et 15 voitures réellement dans la plage sont refusées.
- Tests de l'API : 17/17. Le test « tous les modèles ont un prix » vérifie maintenant qu'aucun modèle de la liste n'est inconnu, car certains sont hors plage.

## Partie N : contrat de l'API pour le site (étape 0 du site web)

_Décisions du 18/12/2026. Elles remplacent les routes de la partie I et une partie de la limite de prix de la partie M. Le modèle (v2.2) n'a pas changé._

- **Routes** : `GET /health`, `GET /metadata`, `POST /predict` (7 champs obligatoires). CORS retiré : seul le serveur Next.js appelle l'API.
- **Seuil des badges** : 20 %, proche de la fourchette à 80 % en confiance haute (-17 % à +18 %). Sur les annonces du test 20 % en confiance haute ou moyenne : 9,9 % de bonnes affaires, 79,5 % de prix corrects, 10,6 % de surévalués. Le seuil a été choisi en regardant ce test.
- **Confiance** : règle de `src/confidence.py` inchangée ; haute et moyenne deviennent « normale ». Quatre raisons de confiance faible : `rare_model`, `low_price`, `old_car`, `high_price`.
- **Prix estimé sous 15 000 TND** : il est maintenant donné, en confiance faible et donc sans badge. Au-dessus de 200 000 TND : toujours pas de prix (`out_of_range`).
- **Hors domaine ou invalide** : une voiture réelle que le modèle ne couvre pas (électrique, puissance de 40 CV) reçoit une réponse 200 sans prix ; une valeur absurde (année 2050, kilométrage négatif) reçoit une erreur 422.
- **`models/metadata.json`** : créé par `api/creer_metadata.py`, qui recalcule les métriques sur les mêmes 20 % de test (MAE 8 928, RMSE 21 659, R² 0,785). L'API refuse de démarrer si la version de scikit-learn est différente.
- **Tests** : `python -m pytest -q`, 35 réussis.
