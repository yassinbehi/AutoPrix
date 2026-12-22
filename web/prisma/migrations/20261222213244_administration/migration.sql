-- AlterTable
ALTER TABLE "Annonce" ADD COLUMN     "masquee" TIMESTAMP(3),
ADD COLUMN     "raisonMasquage" TEXT;

-- AlterTable
ALTER TABLE "Utilisateur" ADD COLUMN     "estAdmin" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "suspendu" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ActionAdmin" (
    "id" SERIAL NOT NULL,
    "adminId" INTEGER,
    "adminEmail" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "cible" TEXT NOT NULL,
    "details" TEXT,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActionAdmin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ActionAdmin_date_idx" ON "ActionAdmin"("date");
