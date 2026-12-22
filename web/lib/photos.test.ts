import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { preparerPhotos } from "./photos";

const fichier = (contenu: BlobPart) => new File([contenu], "photo.jpg", { type: "image/jpeg" });

describe("preparerPhotos", () => {
  it("réduit la photo et efface ses données cachées, dont la position GPS", async () => {
    const source = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#888" } })
      .withExif({ IFD3: { GPSLatitude: "36/1 48/1 0/1", GPSLatitudeRef: "N" } })
      .jpeg()
      .toBuffer();
    expect((await sharp(source).metadata()).exif).toBeDefined();

    const resultat = await preparerPhotos([fichier(new Uint8Array(source))]);
    if ("erreur" in resultat) throw new Error(resultat.erreur);
    const lue = await sharp(resultat.images[0]).metadata();
    expect([lue.format, lue.width, lue.height]).toEqual(["webp", 1280, 853]);
    expect(lue.exif).toBeUndefined();
  });
  it("refuse un fichier qui n'est pas une image", async () => {
    expect(await preparerPhotos([fichier("<script>alert(1)</script>")])).toHaveProperty("erreur");
  });
  it("refuse plus de 6 photos", async () => {
    expect(await preparerPhotos(Array(7).fill(fichier("x")))).toEqual({ erreur: "6 photos au maximum." });
  });
  it("accepte une liste vide (l'action de publication exige une photo)", async () => {
    expect(await preparerPhotos([])).toEqual({ images: [] });
  });
});
