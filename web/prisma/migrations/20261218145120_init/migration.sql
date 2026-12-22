-- CreateEnum
CREATE TYPE "Badge" AS ENUM ('BONNE_AFFAIRE', 'PRIX_CORRECT', 'SUREVALUE');

-- CreateTable
CREATE TABLE "Utilisateur" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "motDePasseHache" TEXT NOT NULL,
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Utilisateur_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Annonce" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "prixVendeur" INTEGER NOT NULL,
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "estDemo" BOOLEAN NOT NULL DEFAULT false,
    "utilisateurId" INTEGER NOT NULL,

    CONSTRAINT "Annonce_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vehicule" (
    "annonceId" INTEGER NOT NULL,
    "marque" TEXT NOT NULL,
    "modele" TEXT NOT NULL,
    "annee" INTEGER NOT NULL,
    "kilometrage" INTEGER NOT NULL,
    "carburant" TEXT NOT NULL,
    "boite" TEXT NOT NULL,
    "puissanceFiscale" INTEGER NOT NULL,

    CONSTRAINT "Vehicule_pkey" PRIMARY KEY ("annonceId")
);

-- CreateTable
CREATE TABLE "Estimation" (
    "annonceId" INTEGER NOT NULL,
    "disponible" BOOLEAN NOT NULL,
    "prixEstime" INTEGER,
    "raison" TEXT,
    "confiance" TEXT,
    "raisonConfiance" TEXT,
    "seuilBadgePct" DOUBLE PRECISION,
    "dateEstimation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "modeleMLId" INTEGER,

    CONSTRAINT "Estimation_pkey" PRIMARY KEY ("annonceId")
);

-- CreateTable
CREATE TABLE "ModeleML" (
    "id" SERIAL NOT NULL,
    "version" TEXT NOT NULL,
    "algorithme" TEXT NOT NULL,
    "mae" INTEGER NOT NULL,
    "rmse" INTEGER NOT NULL,
    "r2" DOUBLE PRECISION NOT NULL,
    "dateEntrainement" DATE NOT NULL,

    CONSTRAINT "ModeleML_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Utilisateur_email_key" ON "Utilisateur"("email");

-- CreateIndex
CREATE INDEX "Annonce_prixVendeur_idx" ON "Annonce"("prixVendeur");

-- CreateIndex
CREATE INDEX "Vehicule_marque_modele_idx" ON "Vehicule"("marque", "modele");

-- CreateIndex
CREATE INDEX "Vehicule_annee_idx" ON "Vehicule"("annee");

-- CreateIndex
CREATE INDEX "Vehicule_carburant_idx" ON "Vehicule"("carburant");

-- CreateIndex
CREATE INDEX "Vehicule_boite_idx" ON "Vehicule"("boite");

-- CreateIndex
CREATE UNIQUE INDEX "ModeleML_version_key" ON "ModeleML"("version");

-- AddForeignKey
ALTER TABLE "Annonce" ADD CONSTRAINT "Annonce_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "Utilisateur"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vehicule" ADD CONSTRAINT "Vehicule_annonceId_fkey" FOREIGN KEY ("annonceId") REFERENCES "Annonce"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Estimation" ADD CONSTRAINT "Estimation_annonceId_fkey" FOREIGN KEY ("annonceId") REFERENCES "Annonce"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Estimation" ADD CONSTRAINT "Estimation_modeleMLId_fkey" FOREIGN KEY ("modeleMLId") REFERENCES "ModeleML"("id") ON DELETE SET NULL ON UPDATE CASCADE;
