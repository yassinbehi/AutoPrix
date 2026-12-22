"use server";

import { revalidatePath } from "next/cache";
import { exigerAdmin, idValide, journaliser } from "@/lib/admin";
import { lireMetadata } from "@/lib/api";
import { estimationAEnregistrer } from "@/lib/estimation";
import { prisma } from "@/lib/prisma";

// Chaque action revérifie le rôle, agit, puis l'inscrit au journal. Elles reçoivent un formulaire,
// pour fonctionner aussi sans JavaScript.

const rafraichir = () => revalidatePath("/admin", "layout");

export async function masquerAnnonce(formulaire: FormData) {
  const admin = await exigerAdmin();
  const id = idValide(formulaire.get("id"));
  const raison = String(formulaire.get("raison") ?? "").trim().slice(0, 200);
  if (!id || raison.length < 3) return;
  const { count } = await prisma.annonce.updateMany({ where: { id }, data: { masquee: new Date(), raisonMasquage: raison } });
  if (count) await journaliser(admin, "masquer", `annonce ${id}`, raison);
  rafraichir();
}

export async function afficherAnnonce(formulaire: FormData) {
  const admin = await exigerAdmin();
  const id = idValide(formulaire.get("id"));
  if (!id) return;
  const { count } = await prisma.annonce.updateMany({ where: { id }, data: { masquee: null, raisonMasquage: null } });
  if (count) await journaliser(admin, "afficher", `annonce ${id}`);
  rafraichir();
}

export async function supprimerAnnonce(formulaire: FormData) {
  const admin = await exigerAdmin();
  const id = idValide(formulaire.get("id"));
  if (!id) return;
  const annonce = await prisma.annonce.findUnique({ where: { id }, select: { titre: true, utilisateurId: true } });
  if (!annonce) return;
  await prisma.annonce.delete({ where: { id } });
  await journaliser(admin, "supprimer_annonce", `annonce ${id}`, `« ${annonce.titre} », vendeur ${annonce.utilisateurId}`);
  rafraichir();
}

// Un administrateur ne peut agir ni sur lui-même ni sur un autre administrateur :
// le rôle se retire en ligne de commande seulement (npm run admin).
async function cibleModifiable(adminId: number, formulaire: FormData) {
  const id = idValide(formulaire.get("id"));
  if (!id || id === adminId) return null;
  const cible = await prisma.utilisateur.findUnique({ where: { id }, select: { id: true, email: true, estAdmin: true } });
  return cible && !cible.estAdmin ? cible : null;
}

export async function suspendreUtilisateur(formulaire: FormData) {
  const admin = await exigerAdmin();
  const cible = await cibleModifiable(admin.id, formulaire);
  if (!cible) return;
  const raison = String(formulaire.get("raison") ?? "").trim().slice(0, 200);
  // versionSession + 1 : ses sessions ouvertes sont fermées tout de suite
  await prisma.utilisateur.update({
    where: { id: cible.id },
    data: { suspendu: new Date(), versionSession: { increment: 1 } },
  });
  await journaliser(admin, "suspendre", `utilisateur ${cible.id}`, [cible.email, raison].filter(Boolean).join(" : "));
  rafraichir();
}

export async function reactiverUtilisateur(formulaire: FormData) {
  const admin = await exigerAdmin();
  const cible = await cibleModifiable(admin.id, formulaire);
  if (!cible) return;
  await prisma.utilisateur.update({ where: { id: cible.id }, data: { suspendu: null } });
  await journaliser(admin, "reactiver", `utilisateur ${cible.id}`, cible.email);
  rafraichir();
}

export async function supprimerUtilisateur(formulaire: FormData) {
  const admin = await exigerAdmin();
  const cible = await cibleModifiable(admin.id, formulaire);
  if (!cible) return;
  const annonces = await prisma.annonce.count({ where: { utilisateurId: cible.id } });
  await prisma.$transaction([
    prisma.echecConnexion.deleteMany({ where: { email: cible.email } }),
    prisma.utilisateur.delete({ where: { id: cible.id } }), // annonces, photos... effacées en cascade
  ]);
  await journaliser(admin, "supprimer_compte", `utilisateur ${cible.id}`, `${cible.email}, ${annonces} annonce(s)`);
  rafraichir();
}

const PAR_LOT = 25;

// Réestime les annonces enregistrées pendant une panne de l'API, ou estimées par une ancienne version du modèle.
// 25 par clic : la page répond vite, et on peut relancer.
export async function reestimer() {
  const admin = await exigerAdmin();
  const metadata = await lireMetadata({ sansCache: true }).catch(() => null);
  if (!metadata) return; // API arrêtée : le tableau de bord l'indique déjà
  const { model } = metadata;
  const annonces = await prisma.annonce.findMany({
    where: {
      vehicule: { isNot: null },
      OR: [
        { estimation: null },
        { estimation: { raison: "api_unavailable" } },
        { estimation: { disponible: true, modeleML: { version: { not: model.version } } } },
      ],
    },
    select: { id: true, vehicule: true },
    orderBy: { id: "asc" },
    take: PAR_LOT,
  });
  let reussies = 0;
  for (const { id, vehicule: v } of annonces) {
    if (!v) continue;
    const estimation = await estimationAEnregistrer(v);
    if (estimation.raison === "api_unavailable") break; // l'API vient de tomber : inutile d'insister
    const valeurs = {
      prixEstime: null, confiance: null, raisonConfiance: null, seuilBadgePct: null, modeleMLId: null,
      ...estimation, dateEstimation: new Date(),
    };
    await prisma.estimation.upsert({ where: { annonceId: id }, update: valeurs, create: { annonceId: id, ...valeurs } });
    reussies++;
  }
  await journaliser(admin, "reestimer", `${reussies} annonce(s)`, `modèle ${model.version}, ${annonces.length} à traiter dans ce lot`);
  rafraichir();
}
