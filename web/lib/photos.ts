// Photos reçues du navigateur : vérifiées, réduites et réécrites avant l'enregistrement.
import "server-only";
import sharp from "sharp";
import { PHOTOS_MAX } from "@/lib/limites";

const COTE_MAX = 1280;
const PIXELS_MAX = 40_000_000; // refuse une petite image qui deviendrait énorme une fois ouverte

export async function preparerPhotos(
  fichiers: FormDataEntryValue[],
): Promise<{ images: Uint8Array<ArrayBuffer>[] } | { erreur: string }> {
  if (fichiers.length > PHOTOS_MAX) return { erreur: `${PHOTOS_MAX} photos au maximum.` };
  const images: Uint8Array<ArrayBuffer>[] = [];
  for (const fichier of fichiers) {
    if (typeof fichier === "string") return { erreur: "Photo invalide." };
    try {
      // L'image est recréée : un faux fichier échoue ici, et les données cachées (position GPS) disparaissent.
      const image = await sharp(await fichier.arrayBuffer(), { limitInputPixels: PIXELS_MAX })
        .rotate() // applique l'orientation du téléphone avant de l'effacer
        .resize(COTE_MAX, COTE_MAX, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();
      images.push(new Uint8Array(image));
    } catch {
      return { erreur: "Un des fichiers n’est pas une image lisible. Choisissez une photo JPEG, PNG ou WebP." };
    }
  }
  return { images };
}
