# Journal du site AutoPrix

Le modèle est décrit dans `ia/docs/journal.md` ; l'installation dans le `README.md` à la racine.

## Architecture

```mermaid
flowchart LR
  N[Navigateur] -->|pages et actions| S[Serveur Next.js]
  S -->|Prisma| B[(PostgreSQL)]
  S -->|FASTAPI_URL, 5 s max| A[API FastAPI]
  A --> M[Modèle Ridge v2.2]
```

Le navigateur n'appelle jamais FastAPI. L'API n'active pas CORS, et `server-only` fait échouer la compilation si un
composant du navigateur importe le client de l'API (`web/lib/api.ts`).

L'IA (`ia/`) et le site (`web/`) sont deux projets séparés. Aucun ne lit les fichiers de l'autre : le seul lien est
l'adresse de l'API dans `FASTAPI_URL`.

## Interface

Sites étudiés : automobile.tn (verdict de prix sur chaque carte, et filtre par verdict avec le nombre d'annonces) et
AutoScout24 (tri au-dessus des résultats, filtres à gauche).

- **Jauge de prix** (`components/JaugePrix.tsx`) : l'élément central, identique sur les cartes, la fiche et le
  formulaire. Le prix estimé est au milieu, les zones suivent le seuil enregistré. Elle va de −50 % à +50 % : au-delà,
  le repère reste au bord et l'écart exact est écrit à côté. Sans badge, elle n'a pas de zones colorées.
- **Couleurs** : définies une seule fois, dans `app/globals.css`. Le vert et l'orange sont réservés aux verdicts, qui
  sont toujours écrits aussi en toutes lettres.
- **Police** Barlow (licence OFL), stockée dans le projet : le site fonctionne sans Internet.
- **Bandeau d'accueil** (`components/BandeauAccueil.tsx`) : une vraie annonce dont le visiteur fait varier le prix ; la
  jauge et le verdict suivent avec la règle de `lib/badge.ts`. Il disparaît dès qu'un filtre est choisi.
- **À comparer avec** : sur chaque fiche, 3 voitures de la même marque d'abord, puis aux prix les plus proches.

## Choix techniques

| Choix | Pourquoi | Autre possibilité |
|---|---|---|
| Next.js 16.5.3 | Pages, actions serveur et sécurité dans un seul projet TypeScript | React + API séparée : deux projets à relier |
| FastAPI séparée | Le modèle scikit-learn est en Python ; il peut changer sans toucher au site | Réécrire le modèle en JavaScript : risque d'écarts |
| PostgreSQL 18.7 | Transactions, contraintes, calcul décimal exact | 19.0, sortie tout récemment |
| Prisma 7.10.1 | Requêtes typées et migrations | L'étiquette `latest` de l'outil pointait sur une version candidate (8.0.0-rc) |
| Auth.js 4.24.15 | Dernière version stable | v5 : encore en bêta |
| TypeScript 5.9.3 | Version choisie par create-next-app | 7.1.2 existe, non testée ici |
| bcrypt, coût 12 | Lent exprès, pour freiner les essais en masse | argon2 : plus récent, mais module natif à compiler ou télécharger |
| Cache Components désactivé | Code plus simple à lire | Option activée par défaut par create-next-app |

## Schéma de la base

```mermaid
erDiagram
  Utilisateur ||--o{ Annonce : publie
  Annonce ||--|| Vehicule : decrit
  Annonce ||--o| Estimation : recoit
  Annonce ||--o{ Photo : montre
  ModeleML |o--o{ Estimation : calcule
  Utilisateur { int id PK  string nom  string email UK  string motDePasseHache  datetime dateCreation }
  Annonce { int id PK  string titre  string description  int prixVendeur  string telephone  datetime dateCreation  boolean estDemo  int utilisateurId FK }
  Vehicule { int annonceId PK  string marque  string modele  int annee  int kilometrage  string carburant  string boite  int puissanceFiscale }
  Estimation { int annonceId PK  boolean disponible  int prixEstime  string raison  string confiance  string raisonConfiance  float seuilBadgePct  datetime dateEstimation  int modeleMLId FK }
  Photo { int id PK  int annonceId FK  int ordre  bytes contenu }
  ModeleML { int id PK  string version UK  string algorithme  int mae  int rmse  float r2  date dateEntrainement }
```

- `Vehicule` et `Estimation` ont pour clé primaire l'id de l'annonce : la base interdit d'en avoir deux.
- Le badge n'est pas stocké. Il est calculé à partir du prix vendeur, du prix estimé, de la confiance et du seuil
  enregistrés. Il ne peut donc pas contredire les prix.
- `seuilBadgePct` et `modeleMLId` sont vides si l'API n'a pas répondu.

## Création d'une annonce

```mermaid
sequenceDiagram
  actor V as Vendeur
  participant S as Serveur Next.js
  participant A as FastAPI
  participant B as PostgreSQL
  V->>S: Estimer le prix
  S->>A: /predict
  A-->>S: prix estimé, confiance, seuil
  S-->>V: prix estimé
  Note over V: l'écart et le badge suivent le prix tapé, sans nouvel appel
  V->>S: Publier
  S->>S: connexion et validation Zod
  S->>A: /predict (de nouveau)
  A-->>S: estimation, ou rien après 5 s
  S->>B: annonce + véhicule + estimation + photos (une transaction)
  S-->>V: fiche de l'annonce
```

Le prix estimé est recalculé à la publication : celui du navigateur pourrait être falsifié, il n'est jamais lu. Si
l'API est en panne, l'annonce est publiée avec une estimation « indisponible ».

## Photos et contact

- **Photos** : de 1 à 6 par annonce. Le navigateur les réduit (1600 px) avant l'envoi, puis le serveur les recrée en WebP de
  1280 px (`lib/photos.ts`). Un faux fichier est donc refusé, et les données cachées, dont la position GPS, sont effacées.
- **Stockées dans PostgreSQL**, pas dans un dossier : elles sont enregistrées dans la même transaction que l'annonce, et
  effacées avec elle. Pour un site avec beaucoup d'images, un stockage de fichiers dédié serait préférable.
- **Téléphone** : numéro tunisien, obligatoire pour publier. Il n'est pas dans la page : une action serveur l'envoie après
  un clic. Cela gêne les robots simples, mais ne les bloque pas tous.

## Mes voitures

`/mes-voitures` montre au vendeur connecté ses annonces, et lui permet de les modifier (titre, description, prix, téléphone) ou de
les supprimer. Chaque action filtre sur l'id de l'annonce **et** sur celui de l'utilisateur de la session : appeler l'action avec l'id d'un autre ne change rien.
La voiture et les photos ne sont pas modifiables : l'estimation enregistrée reste donc valable.
La base efface avec l'annonce son véhicule, son estimation et ses photos.

## Règle du badge

Écart = (prix vendeur − prix estimé) / prix estimé × 100, arrondi à 1 décimale.

- Estimation indisponible ou confiance « faible » : pas de badge.
- Écart < −20 % : Bonne affaire. Écart > +20 % : Surévalué. Sinon, seuil compris : Prix correct.

Le seuil vient de l'API et il est enregistré avec chaque estimation. Sa justification est dans `ia/docs/journal.md`, partie N.

La règle existe en deux versions : `lib/badge.ts` (affichage) et `lib/badge-sql.ts` (filtre). Le filtre doit être
dans la base, sinon les pages de 12 annonces seraient incomplètes. Un test compare les deux sur environ 19 000 cas.

## Sécurité

- Chaque page ou action protégée vérifie la connexion côté serveur.
- Validation Zod côté serveur pour toutes les saisies ; requêtes SQL paramétrées.
- Même message et même durée de réponse si l'e-mail est inconnu ou le mot de passe faux.
- Les arguments des actions serveur ne sont pas journalisés en développement (ils contiennent des mots de passe).
- La fiche montre le nom du vendeur, et son téléphone après un clic. Son e-mail n'est jamais affiché. Les secrets sont dans `web/.env`, ignoré par Git.

## Données de démonstration

5 comptes : le compte démo et 4 vendeurs fictifs (`prisma/seed.ts`), avec 11 ou 12 annonces chacun.

58 vraies annonces de `ia/data/processed/cars_v2.csv`, choisies dans les 20 % de test que le modèle n'a pas appris
(`ia/api/exporter_demo.py`). Le prix vendeur est le prix réel, l'estimation vient de l'API.

**Le mélange est choisi pour montrer tous les cas, il n'est pas représentatif** : 12 bonnes affaires, 28 prix
corrects, 12 surévaluées, et quelques confiances faibles ou estimations indisponibles. Sur les 719 annonces candidates qui
reçoivent un badge, la répartition réelle est de 11 % / 80 % / 9 %.

**Photos** : elles montrent le même modèle, pas la voiture annoncée. Elles viennent de Wikimedia Commons, sous licence libre
(CC0, domaine public, CC BY ou CC BY-SA). L'auteur, la licence et un lien vers l'original sont dans
`prisma/photos-demo/photos.json` et affichés sous la photo. Une voiture sans photo n'est pas créée.

## Limites

- Le prix estimé est un prix d'annonce, pas un prix de vente. L'état, les options et les accidents sont inconnus.
- MAE de 8 928 TND sur le test : le badge est une indication, pas une expertise.
- Une annonce publiée pendant une panne de l'API reste sans estimation.
- Une marque ou un modèle absent des données ne peut pas être choisi dans le formulaire.
- Les voitures électriques, et celles estimées à plus de 200 000 TND, ne reçoivent pas de prix.
- Pour changer la voiture ou les photos, le vendeur doit supprimer l'annonce et la republier.
- Pas de limite du nombre d'essais de connexion, ni de confirmation de l'e-mail.
- L'inscription indique si un e-mail est déjà utilisé.
- `npm audit` signale 3 alertes élevées, dues à une dépendance de l'outil en ligne de commande Prisma, que le site
  n'utilise pas pour répondre aux visiteurs.
- Conçu pour un usage local : une mise en ligne demanderait HTTPS, un hébergement et des sauvegardes.

## Questions probables du jury

**1. Pourquoi le navigateur n'appelle-t-il pas directement l'API ?**
Pour ne pas l'exposer et ne pas faire confiance au navigateur. Le serveur vérifie la connexion, valide les données et
enregistre lui-même le prix estimé.

**2. Pourquoi ne pas stocker le badge ?**
Il se déduit des valeurs enregistrées. Le stocker créerait un risque de contradiction. Le seuil, lui, est enregistré :
changer le seuil demain ne changera pas les anciennes annonces.

**3. Que se passe-t-il si l'API tombe en panne ?**
Le site attend 5 secondes au maximum, puis publie l'annonce avec une estimation « indisponible ». La liste et les
fiches marchent sans l'API, car les estimations sont en base.

**4. Pourquoi un seuil de 20 % ?**
Il est proche de l'erreur normale du modèle : en confiance haute, 80 % des prix réels sont entre −17 % et +18 % de
l'estimation. Un seuil plus bas donnerait des badges dus aux erreurs du modèle. Il a été choisi en regardant le test,
ce qui est une limite.

**5. Pourquoi certaines annonces n'ont-elles pas de badge ?**
Quand le modèle est peu fiable (modèle rare, prix estimé sous 15 000 ou au-dessus de 100 000 TND, voiture de 2000 ou
avant), on montre une estimation indicative et sa raison, sans juger le prix du vendeur.
