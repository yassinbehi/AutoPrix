import NextAuth from "next-auth";
import { optionsAuth } from "@/lib/auth";

const gestionnaire = NextAuth(optionsAuth);

export { gestionnaire as GET, gestionnaire as POST };
