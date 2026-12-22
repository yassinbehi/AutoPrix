-- AlterTable
ALTER TABLE "Annonce" ADD COLUMN     "telephone" TEXT;

-- CreateTable
CREATE TABLE "Photo" (
    "id" SERIAL NOT NULL,
    "annonceId" INTEGER NOT NULL,
    "ordre" INTEGER NOT NULL,
    "contenu" BYTEA NOT NULL,

    CONSTRAINT "Photo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Photo_annonceId_ordre_key" ON "Photo"("annonceId", "ordre");

-- AddForeignKey
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_annonceId_fkey" FOREIGN KEY ("annonceId") REFERENCES "Annonce"("id") ON DELETE CASCADE ON UPDATE CASCADE;
