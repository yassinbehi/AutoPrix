// Client de l'API d'estimation FastAPI.
// "server-only" fait échouer la compilation si un composant du navigateur importe ce fichier.
import "server-only";

const DELAI_MAX_MS = 5000;

// --- Types identiques au contrat de api/main.py ---

export type Sante = { status: "ok"; model_version: string };

export type Borne = { min: number; max: number };

export type Metadata = {
  brands: Record<string, string[]>;
  fuels: string[];
  unsupported_fuels: string[];
  transmissions: string[];
  bounds: { year: Borne; mileage_km: Borne; fiscal_power: Borne };
  price_range: Borne; // prix estimé hors de cette plage : pas de prix (ou confiance faible en dessous)
  low_confidence: Regles;
  badge_threshold_pct: number;
  model: {
    version: string;
    algorithm: string;
    trained_at: string;
    n_test: number;
    mae: number;
    rmse: number;
    r2: number;
    median_error_pct: number;
  };
};

// Conditions qui donnent une confiance faible (src/confidence.py)
export type Regles = {
  min_ads: number;
  price_below: number;
  price_above: number;
  year_at_most: number;
  year_after: number; // année la plus récente des données d'entraînement
};

export type VoitureApi = {
  brand: string;
  model: string;
  year: number;
  mileage_km: number;
  fuel: string;
  transmission: string;
  fiscal_power: number;
};

export type Raison =
  | "unsupported_fuel"
  | "unknown_brand"
  | "unknown_model"
  | "unsupported_transmission"
  | "out_of_range_year"
  | "out_of_range_mileage"
  | "out_of_range_fiscal_power"
  | "out_of_range_price";

export type RaisonConfiance = "low_price" | "rare_model" | "high_price" | "old_car" | "new_car";

export type EstimationApi = {
  available: boolean;
  estimated_price: number | null;
  reason: Raison | null;
  confidence: "normale" | "faible" | null;
  confidence_reason: RaisonConfiance | null;
  model_version: string;
  badge_threshold_pct: number;
};

// --- Appels ---

// Lève une erreur si l'API est éteinte, trop lente ou répond par une erreur :
// c'est à l'appelant de décider quoi faire.
async function appeler<T>(chemin: string, options: RequestInit): Promise<T> {
  const url = process.env.FASTAPI_URL;
  const cle = process.env.API_SECRET;
  if (!url) throw new Error("FASTAPI_URL est absente du fichier .env");
  if (!cle) throw new Error("API_SECRET est absente du fichier .env");
  const reponse = await fetch(new URL(chemin, url), {
    ...options,
    // Clé partagée avec l'API : sans elle, /metadata et /predict répondent 401
    headers: { ...options.headers, "X-API-Key": cle },
    signal: AbortSignal.timeout(DELAI_MAX_MS),
  });
  if (!reponse.ok) throw new Error(`L'API a répondu ${reponse.status} sur ${chemin}`);
  return (await reponse.json()) as T;
}

export function lireSante(): Promise<Sante> {
  return appeler("/health", { cache: "no-store" });
}

// Les listes changent rarement : réponse gardée en cache pendant une heure.
export function lireMetadata({ sansCache = false } = {}): Promise<Metadata> {
  return appeler("/metadata", sansCache ? { cache: "no-store" } : { next: { revalidate: 3600 } });
}

export function predire(voiture: VoitureApi): Promise<EstimationApi> {
  return appeler("/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(voiture),
    cache: "no-store",
  });
}
