# AutoPrix

> **Compte administrateur (base locale de développement)**
>
> | E-mail | Mot de passe | Page |
> |---|---|---|
> | `behiyassin98@gmail.com` | `12345678` | http://localhost:3000/admin (lien « Admin » dans l'en-tête une fois connecté) |
>
> Ce mot de passe ne vaut que pour la base de ce poste. Le changer (lien « Mot de passe oublié » sur la page de
> connexion, le lien s'affiche dans le terminal du site) avant de mettre le site en ligne ou de partager ce fichier :
> quiconque lit ce README peut se connecter en administrateur.

Marketplace de voitures d'occasion en Tunisie. Chaque annonce affiche le prix du vendeur et le prix estimé par un
modèle de machine learning, avec l'écart en % et un badge (Bonne affaire, Prix correct, Surévalué).

Deux projets indépendants, qui ne communiquent que par HTTP :

| Dossier | Rôle | Documentation |
|---|---|---|
| `ia/` | Intelligence artificielle, en Python : données, entraînement, modèle, API d'estimation | `ia/README.md`, `ia/docs/journal.md` |
| `web/` | Site, en TypeScript : Next.js, Prisma, PostgreSQL, Auth.js | `web/README.md`, `web/docs/journal-web.md` |

Aucun des deux ne lit les fichiers de l'autre. Le seul lien est l'adresse de l'API, `FASTAPI_URL` dans `web/.env`,
et une clé partagée : `API_SECRET` dans `web/.env` doit être égale à `AUTOPRIX_API_KEY` dans `ia/.env`.
Chaque dossier peut donc être déplacé, ou mis dans son propre dépôt, sans modifier le code.

## Prérequis

- Python 3.14
- Node.js 24.11 ou plus récent
- Docker Desktop, démarré

Les commandes sont écrites pour PowerShell. Chaque bloc part de la racine du projet.

## Installation (une seule fois)

**1. L'API**

```powershell
cd ia
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Ouvrir `ia/.env` et mettre dans `AUTOPRIX_API_KEY` le résultat de
`node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`. Sans clé, l'API refuse de démarrer.

**2. La configuration du site**

```powershell
cd web
Copy-Item .env.example .env
```

Ouvrir `web/.env` et remplir :

- `POSTGRES_PASSWORD` : un mot de passe de lettres et de chiffres, **recopié dans `DATABASE_URL`** à la place de
  `MOT_DE_PASSE` ;
- `AUTH_SECRET` : le résultat de
  `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` ;
- `API_SECRET` : la même valeur que `AUTOPRIX_API_KEY` dans `ia/.env` ;
- `DEMO_MOT_DE_PASSE` : le mot de passe du compte de démonstration (8 caractères minimum).

**3. Le site et la base**

```powershell
cd web
npm ci
docker compose up -d --wait
npx prisma migrate deploy
```

Après une mise à jour du code : relancer `npm ci`, `npx prisma migrate deploy`, puis `npm run build` dans `web/`.

## Lancement

**Terminal 1 : l'API** (http://127.0.0.1:8000/docs)

```powershell
cd ia
.venv\Scripts\python -m uvicorn api.main:app --port 8000
```

**Terminal 2 : le site** (http://localhost:3000)

```powershell
cd web
docker compose up -d --wait
npx prisma db seed
npm run build
npm start
```

`npx prisma db seed` crée 7 comptes et 58 annonces de démonstration, avec photos. Il est utile la première fois seulement, et l'API doit être
lancée. Le relancer remplace les annonces de démo, sans toucher aux autres. Pour développer, `npm run dev` remplace
`npm run build` et `npm start`.

## Compte de démonstration

E-mail : `DEMO_EMAIL` (par défaut `demo@autoprix.example`). Mot de passe : `DEMO_MOT_DE_PASSE`. Les deux sont dans
`web/.env`. Six vendeurs fictifs (`amine@`, `sarra@`, `youssef@`, `ines@`, `karim@` et `leila@autoprix.example`) ont
chacun un mot de passe aléatoire, écrit par le remplissage dans `web/COMPTES.md` et changé à chaque remplissage.
Chacun retrouve ses annonces dans « Mes voitures ». On peut aussi créer un compte sur `/inscription`.

## E-mails

Le site envoie un lien pour confirmer l'adresse (obligatoire avant de publier) et un lien « mot de passe oublié ».
Aucun service d'envoi n'est branché : les e-mails s'affichent dans le terminal du site (terminal 2). Copier le lien
dans le navigateur.

## Administration

`/admin` : chiffres du site, modération des annonces (cacher avec une raison, remettre, supprimer), comptes
(suspendre, réactiver, supprimer), réestimation des annonces publiées pendant une panne de l'API, et journal de
chaque action. Pour tout autre visiteur, la page n'existe pas (404).

Le rôle se donne uniquement en ligne de commande, dans `web/`, pour un compte déjà inscrit :

```powershell
npm run admin -- personne@exemple.tn            # donner le rôle
npm run admin -- personne@exemple.tn --retirer  # le retirer
npm run admin -- --liste                        # voir les administrateurs
```

La personne doit se reconnecter ensuite. Un administrateur ne peut ni suspendre ni supprimer un autre administrateur.

## Règles du site

- Le numéro d'un vendeur n'est montré qu'aux membres connectés, 20 numéros par heure au plus.
- Une annonce reste en ligne 60 jours, puis le vendeur peut la renouveler dans « Mes voitures ». 10 annonces en ligne
  au plus par vendeur.
- Après 5 mots de passe faux, chaque essai doit attendre (30 s, puis 1 min, 2 min... 15 min au plus). Le compte
  n'est jamais bloqué : « Mot de passe oublié » reste possible.

## Tests

```powershell
cd ia
.venv\Scripts\python -m pytest -q     # modèle et API
```

```powershell
cd web
npm test                              # site (la base doit être démarrée)
npm run lint
```

## En cas de problème

| Symptôme | Solution |
|---|---|
| « Estimation indisponible : le service d'estimation ne répondait pas » | Lancer l'API (terminal 1), et vérifier que `API_SECRET` (web) = `AUTOPRIX_API_KEY` (ia) |
| L'API refuse de démarrer : `AUTOPRIX_API_KEY manque` | Remplir `ia/.env` (voir Installation) |
| L'API refuse de démarrer : `ridge_80_20.joblib a changé` | Le fichier du modèle ne correspond plus à `model_sha256` dans `ia/models/metadata.json` : le remettre tel quel |
| Erreur de connexion à la base | Démarrer Docker Desktop, puis `docker compose up -d` dans `web/` |
| `password authentication failed` | Le mot de passe de `DATABASE_URL` doit être celui de `POSTGRES_PASSWORD`. La base garde celui de son premier démarrage |
| La connexion échoue sur un autre port que 3000 | Adapter `NEXTAUTH_URL` dans `web/.env` |

Après cette mise à jour du code, relancer aussi `npx prisma migrate deploy` : la base gagne les tables des comptes et
des limites.

`docker compose down -v` **efface toute la base**. Pour l'arrêter sans rien perdre : `docker compose stop`.
