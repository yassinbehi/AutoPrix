import { prisma } from "@/lib/prisma";

// Image d'une annonce. Une photo n'est jamais modifiée : le navigateur peut la garder en cache.
export async function GET(_: Request, { params }: RouteContext<"/photos/[id]">) {
  const { id } = await params;
  const photo = /^\d{1,9}$/.test(id)
    ? await prisma.photo.findUnique({ where: { id: Number(id) }, select: { contenu: true } })
    : null;
  if (!photo) return new Response("Photo introuvable", { status: 404 });
  return new Response(photo.contenu, {
    headers: {
      "Content-Type": "image/webp",
      // s-maxage : le CDN la garde un jour, ce qui évite de relire la base à chaque visiteur
      "Cache-Control": "public, max-age=31536000, s-maxage=86400, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
