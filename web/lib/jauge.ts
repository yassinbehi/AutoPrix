// Position sur la jauge de prix, en % de sa largeur. Le prix estimé est au milieu (50).
const ETENDUE_PCT = 50; // la jauge va de −50 % à +50 % d'écart

// Au-delà de l'étendue, le repère reste collé au bord.
export function positionJauge(ecartPct: number): number {
  const borne = Math.max(-ETENDUE_PCT, Math.min(ETENDUE_PCT, ecartPct));
  return 50 + (borne / ETENDUE_PCT) * 50;
}
