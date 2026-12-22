// Donne ou retire le rôle d'administrateur. Seul moyen de le faire : aucune page du site ne le permet.
//   npm run admin -- personne@exemple.tn            donner le rôle
//   npm run admin -- personne@exemple.tn --retirer  le retirer
//   npm run admin -- --liste                        voir les administrateurs
import "dotenv/config";
import { prisma } from "@/lib/prisma";

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--liste")) {
    const admins = await prisma.utilisateur.findMany({ where: { estAdmin: true }, select: { id: true, email: true } });
    console.log(admins.length ? admins.map((a) => `${a.id}  ${a.email}`).join("\n") : "Aucun administrateur.");
    return;
  }
  const email = args.find((a) => !a.startsWith("--"))?.trim().toLowerCase();
  if (!email) throw new Error("Indiquez l'e-mail du compte : npm run admin -- personne@exemple.tn");
  const retirer = args.includes("--retirer");
  const compte = await prisma.utilisateur.findUnique({ where: { email } });
  if (!compte) throw new Error(`Aucun compte avec l'e-mail ${email}. Créez-le d'abord sur /inscription.`);
  // versionSession + 1 : la personne se reconnecte, et le changement vaut tout de suite partout
  await prisma.utilisateur.update({
    where: { id: compte.id },
    data: { estAdmin: !retirer, versionSession: { increment: 1 } },
  });
  console.log(`${email} ${retirer ? "n'est plus" : "est maintenant"} administrateur. Reconnectez-vous pour que ce soit pris en compte.`);
}

main()
  .catch((erreur) => {
    console.error(erreur instanceof Error ? erreur.message : erreur);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
