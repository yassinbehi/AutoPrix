# AutoPrix v2: critical review

Reviewed on 2026-12-22. Scope: everything under `ia/` (data, training, API, tests) and `web/` (Next.js, Prisma, auth, seed).
Each weakness lists **where** it is, **why it matters**, and **how to fix it**.

Severity: 🔴 high (wrong results, security or privacy problem, or it breaks soon) · 🟠 medium · 🟡 low (quality or maintainability).

> **Overall.** The code is clean and careful. It validates input on the server, uses parameterised SQL, re-encodes photos, checks ownership on writes and documents its choices. The biggest weaknesses are not in code style. They are in **(1) how honest the ML numbers shown to users are**, **(2) a few privacy and abuse gaps** and **(3) engineering basics: no version control, hard-coded dates, no automated pipeline**.

---

## Summary table

| # | Sev. | Area | Weakness |
|---|---|---|---|
| 1 | 🔴 | ML evaluation | The error figure shown on the site (about 8,900 TND) is optimistic. The real out-of-sample error was about 15,100 TND |
| 2 | 🔴 | ML evaluation | The "use once" final test was later merged into training, so v2.2 has no clean holdout |
| 3 | 🔴 | Time bomb | Year 2026 is hard-coded across the pipeline and API. Model-year 2027 cars become "out of range" in a few days |
| 4 | 🔴 | Privacy | Anyone can scrape every seller's phone number through the unauthenticated `lireTelephone` server action |
| 5 | 🔴 | Engineering | No git repository. `.env`, `COMPTES.md` (plaintext demo passwords) and `.venv` sit in the project folder |
| 6 | 🟠 | ML / product | The 20 % badge threshold is narrower than the model's own uncertainty for "moyenne" confidence |
| 7 | 🟠 | ML | Systematic underpricing of expensive cars (bias −14k at 100–200k TND, −73k above 200k TND) |
| 8 | 🟠 | ML | Linear model with too few features: same depreciation for every brand, no region, trim, condition or options |
| 9 | 🟠 | ML | Ridge `alpha` was picked at the edge of its grid (0.3 = the smallest value tried) |
| 10 | 🟠 | ML | The target is the asking price, not the sale price. "Bonne affaire" is relative to other ads, which is circular |
| 11 | 🟠 | Data leakage | Outlier filter medians are computed with test rows included. Random split with near-duplicates |
| 12 | 🟠 | Security | No rate limiting anywhere (login, sign-up, estimate, phone lookup, uploads) |
| 13 | 🟠 | Product | Estimates are frozen forever. No re-estimation when the model changes or the API was down |
| 14 | 🟠 | UX honesty | Misleading user wording ("cheaper than comparable listings", the "200 000 TND max" reason) |
| 15 | 🟠 | Accounts | No email verification, password reset, account deletion or session revocation |
| 16 | 🟠 | Reproducibility | Scripts run on import, stale scripts point to models that no longer exist, no pipeline |
| 17 | 🟡 | Performance | Photos stored as BYTEA and served through Node. Badge computed per row. 3–4 full queries per page view |
| 18 | 🟡 | Security hardening | No CSP or security headers. FastAPI has no auth if it is ever exposed. joblib/pickle loading |
| 19 | 🟡 | Testing | No tests for the data pipeline, authorization (IDOR), server actions or end-to-end flows |
| 20 | 🟡 | Deployment | Only the database is containerised. No Dockerfile for the API or site, no CI, HTTP-only config |
| 21 | 🟡 | Maintainability | Magic numbers duplicated across Python and TypeScript, demo JSON copied by hand, dead `Badge` enum |
| 22 | 🟡 | Legal / data | Scraped data (automobile.tn, Kaggle) kept raw in the project, with no licence or ToS note |
| 23 | 🟡 | Product scope | No moderation, listing expiry, fraud reporting or per-user listing limit. Search is exact-match only |

---

## 1. Machine learning and evaluation

### 1.1 🔴 The error shown to users is optimistic
- **Where:** `ia/models/metadata.json` (`mae: 8928`), shown in `web/app/annonces/[id]/page.tsx` ("Marge d'erreur moyenne : environ …").
- **Evidence:** `reports/resultat_80_20.csv` gives MAE 8,928 on a **random** 20 % split of the pooled data. The only real out-of-sample test, `reports/test_final.csv` (v2.0 on new automobile.tn ads), gives **MAE 15,116, bias −6,528**. For unknown models it gives MAE 27,781.
- **Why it matters:** A random split of ads collected in the same period and from the same sites measures "interpolation". It does not measure performance on next month's listings. Users are told the error is about 40 % smaller than what was actually observed on fresh data.
- **Fix:** Report a **time-based** or **source-based** holdout (train on older data, test on the newest scrape). Show that figure, or show both. Express the error as a percentage (median about 10–11 %) and as a range, not one MAE.


### 1.3 🟠 The badge threshold ignores the model's own uncertainty
- **Where:** `api/creer_metadata.py` (`SEUIL_BADGE = 20`, chosen from the **haute** interval −17 %/+18 %). The API then merges `haute` and `moyenne` into `normale` (`api/main.py`), and `lib/badge.ts` shows a badge for every `normale` estimate.
- **Evidence:** In `models/ridge_80_20.json`, `fourchettes_80.moyenne = [0.80, 1.294]`. For a "moyenne" car, a fairly priced listing can sit +29 % above the estimate and still be inside the 80 % band. The site labels it **Surévalué** at +20.1 %.
- **Why it matters:** False "Surévalué" and "Bonne affaire" labels hurt sellers and mislead buyers. This is the product's core promise.
- **Fix:** Use a threshold per confidence level (derived from each level's interval), or show the badge only for `haute`. Better still, return the 80 % interval from `/predict`. It is already computed in `predict.estimer()` and then thrown away. Badge the listing only when its price falls **outside** the interval.

### 1.4 🟠 Systematic underpricing at the high end
- **Evidence (`reports/test_final.csv`):** bias −14,239 TND for 100–200k TND cars and −72,797 TND above 200k TND. Within every price band, R² ≤ 0.06 or negative.
- **Why it matters:** For expensive cars the model is almost always low, so honest listings look "overpriced". The confidence rule (above 100k → faible, so no badge) hides part of this. But the 80–100k band and the cars just under it are still affected, and the estimate itself is still displayed.
- **Fix:** Check residuals against predicted price. Try a model with interactions (gradient boosting already scored close: MAE 8,238 vs 7,622 in CV) or add brand × age terms. Calibrate the log back-transform: `exp(E[log y])` underestimates the mean. Apply a smearing correction (Duan) or predict the median on purpose and say so.

### 1.5 🟠 Model too simple and features too few
- **Where:** `src/compare_models.py`: `COLS = year, mileage_km, fiscal_power, fuel, transmission, brand_model, brand`, one-hot + Ridge on log price.
- **Why it matters:**
  - A linear model on log price gives **the same yearly depreciation rate to every brand**. A Dacia and a Mercedes lose value at different speeds.
  - `gouvernorat`/`ville` exist in the raw data (`voitures_tn_2026-12-18.csv`, `voitures.csv`) but are not used. Region matters in Tunisia.
  - No trim, engine size (`cylindree` exists in `voitures.csv`), body type (`carrosserie` exists), colour, first owner, customs status, accident history or options.
  - 280 of 484 brand/model pairs (58 %) have fewer than 5 training ads. `min_frequency=5` groups all of them into one "infrequent" bucket, so the brand coefficient does most of the work for them.
- **Fix:** Add the available columns (`cylindree`, `carrosserie`, region). Add `age × brand` interaction terms or use the monotonic HGB that is already built. Use hierarchical or target encoding for rare models (model → brand → global shrinkage).



### 1.9 🟡 The confidence rule is hand-made and partly hidden
- **Where:** `src/confidence.py` (thresholds 5/10 ads, 15k/20k/80k/100k TND, years 2000/2005).
- The thresholds were tuned on the same cross-validation they are then reported on. The API reduces three levels to two, and the 80 % interval never reaches the user.
- **Fix:** Expose the interval. Consider conformal prediction (split-conformal per confidence group) for intervals with guaranteed coverage.

### 1.10 🟡 Out-of-domain inputs accepted
- `BORNES["mileage_km"] = (0, 1_000_000)`, but training removed ads with ≤ 10 km and filtered ≤ 2,000 km for cars from 2023 or earlier. A 0 km entry gets a price even though the model never saw one.
- **Fix:** Align the API bounds with the training domain, or mark these estimates as `faible`.

---

## 2. Time bombs and hard-coded values

### 2.1 🔴 The year 2026 is hard-coded in many places
| File | Value |
|---|---|
| `ia/src/cleaning.py` | `ANNEE_MIN, ANNEE_MAX = 1970, 2026` |
| `ia/src/predict.py` | `BORNES["year"] = (1970, 2026)` (also sent to the site through `/metadata`) |
| `ia/src/filter_ads.py` | `age = 2026.5 - year` |
| `ia/src/compare_models.py` | `ANNEES = np.arange(1980, 2027)` |
| `ia/src/train_80_20.py` | `"date": "2026-12-18"`, `"version": "2.2"` written by hand |
| `ia/api/main.py` | Pydantic accepts `year ≤ today + 1` (2027), then `BORNES` rejects it as `out_of_range` |

- **Why it matters:** Model-year 2027 cars are already on sale. From January 2027 they cannot be estimated, and the site form refuses them (its max comes from `/metadata`). Pydantic and `BORNES` also contradict each other today.
- **Fix:** Derive the bounds from the training data (`max(year)`) and the current date in one place, saved in `metadata.json`. Write the training date with `date.today()`.

---

## 3. Security and privacy

### 3.1 🔴 Phone numbers can be scraped
- **Where:** `web/app/annonces/[id]/actions.ts`: `lireTelephone(annonceId)` is a public server action with **no authentication and no rate limit**.
- The comment says "robots that read pages won't find it". But server actions are plain POST endpoints. A script can loop over `annonceId = 1..N` and collect every seller's phone number in seconds.
- **Fix:** Require login to reveal a number, or at least rate-limit per IP and session (for example 20 per hour) and log reveals. Consider a CAPTCHA after N reveals, or an in-app message relay.

### 3.2 🟠 No rate limiting or abuse protection
- Login (`lib/auth.ts`, bcrypt cost 12): unlimited password guesses, and each attempt costs about 250 ms of CPU, so it is an easy CPU-exhaustion target.
- Sign-up: unlimited accounts, no email verification, no CAPTCHA.
- `estimerPrix` and `publierAnnonce`: unlimited. Each publish accepts 10 MB (`next.config.ts`) and up to 6 × 40 MP images decoded by `sharp`, which is memory-heavy.
- **Fix:** Add a rate limiter (for example `@upstash/ratelimit`, or a Postgres/Redis token bucket) on auth, sign-up, phone reveal and publish. Lock out an account after repeated failures. Cap the number of listings per user per day.

### 3.3 🔴 Secrets and shared passwords in the project folder, no version control
- The project is **not a git repository**. `.gitignore` excludes `.env`, `COMPTES.md` and `/generated`, but without git it protects nothing. Zip the folder for a teacher or upload it, and these files go with it:
  - `web/.env`: database password and `AUTH_SECRET`.
  - `web/COMPTES.md`: the demo password **in plaintext**, shared by all 5 accounts.
  - `ia/.venv`, `.pytest_cache`, `tsconfig.tsbuildinfo`, `generated/prisma` (build artefacts).
- **Fix:** `git init` now, commit, and check with `git status --ignored`. Make the deliverable with `git archive` so ignored files cannot leak. Rotate `AUTH_SECRET` and the demo password if the folder was ever shared. Give each demo account its own random password (or no login at all for the four fake sellers).

### 3.4 🟡 Missing hardening
- No Content-Security-Policy, `Referrer-Policy`, `Permissions-Policy` or HSTS headers in `next.config.ts`.
- `NEXTAUTH_URL=http://…`: fine locally, but there is no production profile with `https` and secure cookies.
- FastAPI (`api/main.py`) has no authentication. It is safe while bound to `127.0.0.1`, but nothing stops a deploy from exposing it. Add a shared-secret header or keep it on a private network.
- `joblib.load` deserialises a pickle and runs code. That is acceptable for your own file, but verify a SHA-256 of the model at start-up (the pattern already exists in `evaluate_final.py`).
- JWT sessions cannot be revoked. A stolen cookie stays valid until it expires, and there is no "log out everywhere".

### 3.5 🟠 Account lifecycle missing
- No password reset, email verification, account deletion or data export. Tunisia's personal data law (Loi organique 2004-63) and the GDPR both expect users to be able to delete their data, and phone numbers are personal data.
- **Fix:** Add "delete my account" (cascade to listings), "forgot password", and verify the email at sign-up.

---

## 4. Product correctness and UX honesty

### 4.1 🟠 Estimates are frozen forever
- **Where:** `lib/estimation.ts::estimationAEnregistrer` runs only at publish time, and the schema comment says "Valeurs figées à la création".
- If the API was down, the listing is stored with `api_unavailable` and **never estimated later**. When a new model version ships, old listings keep old prices and old badge thresholds, so the site mixes model versions in one list and one filter.
- In fallback mode (API down), make and model become **free text** (`validation.ts`, `FormulaireAnnonce.tsx`). That allows "renault clio " and "Renault | Clio" variants that later filters and estimates will not match.
- **Fix:** Add a background job (cron or queue) that re-estimates listings with `api_unavailable` or an old `modeleMLId`. Store `modeleMLId` per estimate (already done) and add a `reestimer` script. When the API is down, block publishing or keep a cached brand list rather than accepting free text.

### 4.2 🟠 Misleading wording
- `lib/format.ts::phraseBadge`: "X % moins cher que **les annonces comparables**". It is a model estimate, not an average of comparable ads.
- `RAISONS.out_of_range`: "(200 000 TND au maximum)". The same reason is returned for year, mileage or fiscal power out of bounds (`api/main.py`), so a 1965 car is told it is too expensive.
- "Prix estimé à partir de milliers d'annonces… Marge d'erreur moyenne ~8 900 TND": see 1.1.
- **Fix:** Use separate reason codes (`out_of_range_price`, `out_of_range_year`…) and change the wording to "than our estimate".

### 4.3 🟡 Weak "similar listings"
- `lib/recherche.ts::annoncesSimilaires` sorts the whole table by "same brand, then closest price". A 2004 Clio and a 2023 Mégane count as "similar".
- **Fix:** Rank by same model, then year ±2, then price. Add an index or a `WHERE` prefilter.

### 4.4 🟡 Scope gaps for a marketplace
- no listing expiry.
- One user can post unlimited listings.
- Search is exact match on make and model only. There is no free-text search, location filter.

---




fixed






## 5. Engineering, reproducibility and maintainability

### 5.1 🔴 No version control (see 3.3)
Besides the security issue, there is no history, no diffs and no rollback. The detailed `docs/journal.md` effectively replaces commit messages.

### 5.2 🟠 The ML pipeline is not reproducible end to end
- Every script runs its work **at module level** (`merge_sources.py`, `train_final.py`, `train_80_20.py`, `prepare_test.py`…). Importing a module retrains models or rewrites files.
- There is no single entry point (Makefile, `dvc.yaml`, `python -m pipeline`) and the run order lives only in the journal.
- **Stale scripts:** `evaluate_final.py` expects `models/ridge_v2.joblib`, and `train_final.py` and `train_v21.py` write `ridge_v2` and `ridge_v21`. None of these exist in `models/`. That is dead code, and running it overwrites reports.
- `sys.path.insert(0, "src")` is used instead of a package (`pyproject.toml`, `src/autoprix/__init__.py`).
- There are no data checksums for the inputs of v2.2. `train_final.py` records a SHA-256, `train_80_20.py` does not.
- **Fix:** Wrap each step in `main()`, add a `Makefile` or `dvc.yaml` with explicit inputs and outputs, delete or archive the v2.0 and v2.1 scripts, and write data hashes and git commit IDs into `ridge_80_20.json`.

### 5.3 🟡 Duplicated constants across two languages
| Rule | Places |
|---|---|
| 15,000 / 100,000 / 200,000 TND limits | `confidence.py`, `predict.py` (`PLAGE_FIABLE`), `api/main.py` (`prix <= 15_000` literal), `lib/format.ts` text |
| Bounds 1970–2026 / 3–25 CV / 0–1M km | `cleaning.py`, `predict.py`, `prepare_test.py`, `lib/estimation.ts` (fallback) |
| Badge rule | `lib/badge.ts` and `lib/badge-sql.ts` (well tested against each other, but still two copies) |
| Demo listings | `ia/exports/annonces-demo.json` and `web/prisma/annonces-demo.json`, copied by hand |
| Fonts | `web/app/polices` and `web/docs/poster/fonts` |

- **Fix:** Make `/metadata` the only source the site reads for limits and texts. In Python, keep the constants in one `config.py`.

### 5.4 🟡 Small code smells
- The `Badge` enum in `schema.prisma` and the migration is never used by any table. It exists only to generate a TS type.
- `requirements.txt` mixes runtime and dev dependencies (`jupyter`, `matplotlib` and `pytest` are installed for the API). Split them into `requirements.txt` and `requirements-dev.txt`.
- `ia/notebooks/` is empty. The 130 KB PDF in `ia/` belongs in `docs/`.
- French identifiers with English API fields (`brand` ↔ `marque`) need a translation layer (`lib/estimation.ts`). That is acceptable, but be consistent.
- The bleeding-edge stack (Python 3.14, Next 16.5, Prisma 7.10, pandas 3.1) is fine for a class but risky for anyone reproducing it later. Document the exact versions and add `.python-version` and `.nvmrc`.

### 5.5 🟡 Performance and scalability
- Photos are `BYTEA` in Postgres and served through a Node route (`app/photos/[id]/route.ts`). That makes the database and backups large, and nothing is cached on a CDN. Use object storage (S3/R2/MinIO) and store only the URL.
- The home page runs a `count(*)`, a page query, `compterVerdicts` (a second full scan with the badge `CASE`), `marquesEnVente` (`DISTINCT` over the whole table) and `annonceVedette` on **every request**, with no caching.
- The badge filter evaluates a `CASE` expression per row, which no index can use. Store `ecartPct` or the badge as a generated column, and index it.
- `OFFSET` pagination slows down on deep pages. Keyset pagination works better.
- Publishing waits synchronously for the API (5 s timeout) plus a second `/metadata` call the first time a model version is seen.

### 5.6 🟡 Testing gaps
- **ML:** `tests/test_api.py` is good for API behaviour, but nothing tests `cleaning.py`, `filter_ads.py`, `apply_mapping` or the merge rules. A regression in the data pipeline would go unnoticed. There is no data validation (schema or ranges) with something like `pandera` or Great Expectations.
- **Web:** unit tests cover pure helpers only. There are no tests for:
  - authorization: user A editing or deleting user B's listing (the code is correct, but no test locks it in);
  - server actions (`publierAnnonce`, `modifierAnnonce`, `inscrire`);
  - end-to-end flows (Playwright: sign up → publish → badge shown).
- `badge-sql.test.ts` needs a live database, so `npm test` fails without Docker. Tag it as an integration test.
- No CI runs `pytest`, `vitest` or `eslint` automatically.

### 5.7 🟡 Deployment
- Only Postgres is in `docker-compose.yml`. The API and site are started by hand in two terminals.
- **Fix:** Add Dockerfiles for `ia/` and `web/`, run all three services in one compose file with health checks, and add a GitHub Actions workflow (test, lint, build).

### 5.8 🟡 Data provenance and licence
- Raw scraped files (`data_sources/voitures.csv`, `data/final_test/voitures_tn_2026-12-18.csv`, with titles, URLs and location) are stored in the project, and the scraper code is not included.
- There is no note on the source sites' terms of service, the Kaggle dataset licence, or whether seller data is included.
- **Fix:** Add a `DATA.md` with source, date, licence and scraping method, remove columns the model does not need, and keep raw data out of the deliverable.
