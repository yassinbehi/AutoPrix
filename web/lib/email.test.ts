// Aucun e-mail réel : fetch est remplacé.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { envoyerEmail } from "./email";

const message = { a: "client@autoprix.example", sujet: "Sujet", texte: "Lien secret" };
const fetchFaux = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchFaux);
  vi.stubEnv("EMAIL_TRANSPORT", "brevo");
  vi.stubEnv("BREVO_API_KEY", "cle-test");
  vi.stubEnv("EMAIL_EXPEDITEUR", "site@autoprix.example");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  fetchFaux.mockReset();
});

it("envoie le message à Brevo", async () => {
  fetchFaux.mockResolvedValue(new Response("{}", { status: 201 }));
  await envoyerEmail(message);
  const [url, options] = fetchFaux.mock.calls[0];
  expect(url).toBe("https://api.brevo.com/v3/smtp/email");
  expect(options.headers["api-key"]).toBe("cle-test");
  expect(JSON.parse(options.body)).toEqual({
    sender: { name: "AutoPrix", email: "site@autoprix.example" },
    to: [{ email: message.a }],
    subject: "Sujet",
    textContent: "Lien secret",
  });
});

it("signale un refus de Brevo", async () => {
  fetchFaux.mockResolvedValue(new Response('{"code":"unauthorized"}', { status: 401 }));
  await expect(envoyerEmail(message)).rejects.toThrow(/401.*unauthorized/);
});

it.each(["BREVO_API_KEY", "EMAIL_EXPEDITEUR"])("refuse d'envoyer sans %s", async (nom) => {
  vi.stubEnv(nom, "");
  await expect(envoyerEmail(message)).rejects.toThrow(nom);
  expect(fetchFaux).not.toHaveBeenCalled();
});

it("n'affiche jamais un e-mail dans la console d'un site en HTTPS", async () => {
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  vi.stubEnv("EMAIL_TRANSPORT", "console");
  vi.stubEnv("NEXTAUTH_URL", "https://autoprix.example");
  await expect(envoyerEmail(message)).rejects.toThrow("HTTPS");
  expect(log).not.toHaveBeenCalled();
  vi.stubEnv("NEXTAUTH_URL", "http://localhost:3000");
  await envoyerEmail(message);
  expect(log).toHaveBeenCalledOnce();
});
