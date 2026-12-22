-- DropForeignKey
ALTER TABLE "Annonce" DROP CONSTRAINT "Annonce_utilisateurId_fkey";

-- AlterTable
ALTER TABLE "Annonce" ADD COLUMN     "dateExpiration" TIMESTAMP(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP + '60 days'::interval),
ADD COLUMN     "gouvernorat" TEXT;

-- AlterTable
ALTER TABLE "ModeleML" ADD COLUMN     "erreurMedianePct" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "Utilisateur" ADD COLUMN     "emailVerifie" TIMESTAMP(3),
ADD COLUMN     "versionSession" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "JetonCompte" (
    "id" SERIAL NOT NULL,
    "utilisateurId" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "hache" TEXT NOT NULL,
    "expire" TIMESTAMP(3) NOT NULL,
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JetonCompte_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevelationTelephone" (
    "id" SERIAL NOT NULL,
    "utilisateurId" INTEGER NOT NULL,
    "annonceId" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RevelationTelephone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompteurLimite" (
    "cle" TEXT NOT NULL,
    "debut" TIMESTAMP(3) NOT NULL,
    "compte" INTEGER NOT NULL,

    CONSTRAINT "CompteurLimite_pkey" PRIMARY KEY ("cle","debut")
);

-- CreateTable
CREATE TABLE "EchecConnexion" (
    "email" TEXT NOT NULL,
    "echecs" INTEGER NOT NULL,
    "dernier" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EchecConnexion_pkey" PRIMARY KEY ("email")
);

-- CreateIndex
CREATE UNIQUE INDEX "JetonCompte_hache_key" ON "JetonCompte"("hache");

-- CreateIndex
CREATE INDEX "JetonCompte_utilisateurId_type_idx" ON "JetonCompte"("utilisateurId", "type");

-- CreateIndex
CREATE INDEX "RevelationTelephone_utilisateurId_date_idx" ON "RevelationTelephone"("utilisateurId", "date");

-- CreateIndex
CREATE INDEX "Annonce_dateExpiration_idx" ON "Annonce"("dateExpiration");

-- CreateIndex
CREATE INDEX "Annonce_utilisateurId_idx" ON "Annonce"("utilisateurId");

-- CreateIndex
CREATE INDEX "Annonce_gouvernorat_idx" ON "Annonce"("gouvernorat");

-- AddForeignKey
ALTER TABLE "JetonCompte" ADD CONSTRAINT "JetonCompte_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "Utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevelationTelephone" ADD CONSTRAINT "RevelationTelephone_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "Utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevelationTelephone" ADD CONSTRAINT "RevelationTelephone_annonceId_fkey" FOREIGN KEY ("annonceId") REFERENCES "Annonce"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Annonce" ADD CONSTRAINT "Annonce_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "Utilisateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Écrit à la main : les annonces existantes expirent 60 jours après leur création, pas après cette migration
UPDATE "Annonce" SET "dateExpiration" = "dateCreation" + '60 days'::interval;

-- Écrit à la main : les comptes créés avant la vérification des e-mails sont considérés comme vérifiés
UPDATE "Utilisateur" SET "emailVerifie" = "dateCreation" WHERE "emailVerifie" IS NULL;

-- Écrit à la main : recherche sans tenir compte des accents (« Citroen » trouve « Citroën »)
CREATE EXTENSION IF NOT EXISTS unaccent;
