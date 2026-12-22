# Rapport de fusion (partie D)

| Source | Lues | Nettoyées | Dans cars_v2 |
|---|---|---|---|
| mon_dataset | 2815 | 2749 | 2692 |
| kaggle | 6914 | 2804 | 2614 |
| **Total** | | | **5306** |

## Doublons entre sources (annonces Kaggle)

- mêmes 7 variables, même prix : 19 retirées
- mêmes 7 variables, prix différent : 21 retirées
- mêmes variables mais au moins une vide, prix différent : 15, traitées comme republications
- même annonce, kilométrage Kaggle en milliers : 4 retirées

## Annonces retirées car elles fausseraient la comparaison

203 annonces, détail dans `reports/annonces_supprimees.csv`.

| Motif | Mon dataset | Kaggle |
|---|---|---|
| kilométrage <= 2 000, année <= 2023 | 14 | 12 |
| kilométrage factice | 0 | 7 |
| plus de 60 000 km par an | 1 | 8 |
| prix factice | 0 | 34 |
| prix incohérent avec la marque | 1 | 8 |
| prix incohérent avec le même modèle | 12 | 19 |
| republication (mêmes 7 variables) | 29 | 58 |

## Écart de prix Kaggle / mon dataset

- 307 couples (modèle, année) avec au moins 2 annonces par source
- écart médian : **+1.1%** (seuil 5%) -> fusion directe
- écart moyen : +7.6%, tiré par quelques prix Kaggle mal saisis
- après retrait des annonces fausses : médiane +1.2%, moyenne +3.0%
- moitié centrale des écarts : de -5.3% à +9.9%

## Marques et modèles

| | Mon dataset seul | Après fusion |
|---|---|---|
| Marques | 45 | 47 |
| Couples brand_model | 362 | 426 |
| Couples rares (< 5 annonces) | 224 (61.9%) | 223 (52.3%) |
| Annonces d'un modèle rare | 16.3% | 8.2% |

Repère v1.0 : 64 % de couples rares.

**64 des 224 couples rares sont devenus fréquents** grâce à la fusion. La fusion ajoute 64 couples nouveaux, dont 63 rares.

## Valeurs manquantes (aucune imputation)

| Colonne | Nombre | % |
|---|---|---|
| brand | 0 | 0.0% |
| model | 0 | 0.0% |
| year | 0 | 0.0% |
| mileage_km | 557 | 10.5% |
| fuel | 31 | 0.6% |
| transmission | 67 | 1.3% |
| fiscal_power | 403 | 7.6% |
| price_tnd | 0 | 0.0% |

## Valeurs extrêmes restantes (listées)

130 annonces, détail dans `reports/valeurs_extremes.csv`.

| Motif | Mon dataset | Kaggle |
|---|---|---|
| prix > 3 fois la médiane du modèle | 7 | 8 |
| prix < 0,3 fois la médiane du modèle | 13 | 32 |
| prix factice probable (123456) | 0 | 0 |
| prix > 300 000 TND | 6 | 1 |
| kilométrage > 500 000 | 23 | 13 |
| kilométrage < 1 000, année <= 2024 | 0 | 0 |
| année < 1980 | 6 | 6 |
| puissance >= 20 CV | 9 | 11 |

## Couples devenus fréquents

Alfa Romeo | Mito (3→5), Audi | A6 (4→8), BMW | Serie 3 GT (3→7), BMW | X3 (4→9), BMW | X6 (3→5), Chevrolet | Captiva (4→7), Chevrolet | Spark (3→5), Citroën | AX (2→6), Citroën | C1 (3→7), Citroën | C15 (3→6), Citroën | C35 (4→9), Citroën | DS (4→6), Citroën | DS5 (4→5), Fiat | Linea (2→5), Fiat | Scudo (2→5), Ford | Focus C-MAX (4→12), Ford | Ka (2→8), Ford | Mondeo (3→5), Ford | Transit (3→5), Honda | CR-V (4→5), Hyundai | Accent (4→6), Hyundai | Creta (1→8), Jeep | Wrangler (3→6), Kia | Seltos (4→10), Kia | Sorento (3→6), Land Rover | Range Rover (3→6), MG | GT (4→12), MG | HS (3→10), Mazda | CX-9 (2→5), Mazda | E2000 (4→6), Mazda | MX3 (3→7), Mercedes-Benz | 190 (4→6), Mercedes-Benz | Classe B (3→7), Mini | Countryman (4→6), Mini | One (3→6), Mitsubishi | Canter (3→6), Mitsubishi | L200 (3→11), Mitsubishi | Pajero (3→7), Opel | Kadett (2→7), Opel | Mokka (4→6), Peugeot | 106 (4→9), Peugeot | 307 (4→9), Peugeot | 405 (4→5), Peugeot | 407 (2→10), Peugeot | Boxer (4→8), Peugeot | Tepee (2→5), Renault | Captur (3→17), Renault | Express (3→11), Renault | Fluence (2→8), Renault | Kadjar (4→8), Renault | R19 (4→10), Renault | Scenic (4→5), SEAT | Arosa (4→10), SEAT | Leon ST (4→6), SEAT | Tarraco (2→6), SsangYong | Korando (4→6), Suzuki | Grand Vitara (3→6), Suzuki | Jimny (2→5), Suzuki | Vitara (2→6), Toyota | Aygo (4→11), Volkswagen | Touareg (3→7), Volkswagen | Touran (4→6), Volkswagen | Transporter (3→7), Volvo | XC60 (1→5)
