// Limites connues du serveur et du navigateur
export const PHOTOS_MAX = 6;

// Une annonce reste en ligne 60 jours ; le vendeur peut la renouveler.
export const DUREE_ANNONCE_JOURS = 60;
export const ANNONCES_ACTIVES_MAX = 10;

export const dateExpirationNouvelle = (maintenant = new Date()) =>
  new Date(maintenant.getTime() + DUREE_ANNONCE_JOURS * 24 * 3600 * 1000);

export const estActive = (annonce: { dateExpiration: Date }, maintenant = new Date()) =>
  annonce.dateExpiration > maintenant;

// Numéros de téléphone affichés par utilisateur connecté et par heure
export const REVELATIONS_PAR_HEURE = 20;
