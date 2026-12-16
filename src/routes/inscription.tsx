import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { inscrireRestaurant } from "@/lib/inscription.functions";

export const Route = createFileRoute("/inscription")({
  head: () => ({
    meta: [
      { title: "Créer mon restaurant — Speedy Menu Pro" },
      {
        name: "description",
        content:
          "Inscrivez votre restaurant et lancez votre menu QR en quelques minutes. Essai gratuit.",
      },
      { property: "og:title", content: "Créer mon restaurant — Speedy Menu Pro" },
      {
        property: "og:description",
        content: "Menu QR, commandes en temps réel et caisse pour votre restaurant.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Inscription,
});

function Inscription() {
  const navigate = useNavigate();
  const inscrire = useServerFn(inscrireRestaurant);
  const [f, setF] = useState({
    nom_restaurant: "",
    telephone: "",
    adresse: "",
    nom_complet: "",
    email: "",
    mot_de_passe: "",
  });
  const [envoi, setEnvoi] = useState(false);
  const [succes, setSucces] = useState<{ email: string; confirmationRequise: boolean } | null>(
    null,
  );
  const maj = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: e.target.value });

  async function soumettre(e: React.FormEvent) {
    e.preventDefault();
    setEnvoi(true);
    try {
      const res = await inscrire({
        data: { ...f, redirection: `${window.location.origin}/auth` },
      });
      setSucces({ email: f.email.trim(), confirmationRequise: res.confirmationRequise });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Inscription impossible.");
    } finally {
      setEnvoi(false);
    }
  }

  if (succes) {
    return (
      <div className="grid min-h-screen place-items-center bg-sidebar px-4 py-10 text-sidebar-foreground">
        <div className="w-full max-w-md space-y-4 rounded-3xl bg-card p-6 text-center text-card-foreground shadow-xl">
          <h1 className="font-display text-2xl font-extrabold">Restaurant et compte créés</h1>
          <p className="text-sm text-muted-foreground">
            Votre restaurant et votre compte gérant (<strong>{succes.email}</strong>) sont créés et
            prêts à se connecter sur{" "}
            <Link to="/auth" className="font-medium underline">
              /auth
            </Link>
            .
          </p>
          {succes.confirmationRequise ? (
            <p className="text-xs text-muted-foreground">
              Si la confirmation par e-mail est activée, un lien d'activation vous a été envoyé :
              pensez à vérifier vos courriers indésirables (spams) avant de vous connecter.
            </p>
          ) : null}
          <Button className="w-full rounded-2xl" onClick={() => void navigate({ to: "/auth" })}>
            Aller à la connexion
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-screen place-items-center bg-sidebar px-4 py-10 text-sidebar-foreground">
      <form
        onSubmit={soumettre}
        className="w-full max-w-md space-y-4 rounded-3xl bg-card p-6 text-card-foreground shadow-xl"
      >
        <div>
          <Link to="/" className="text-xs text-muted-foreground underline">
            ← Speedy Menu Pro
          </Link>
          <h1 className="mt-2 font-display text-2xl font-extrabold">Créer mon restaurant</h1>
          <p className="mt-1 text-xs text-muted-foreground">Essai gratuit, sans carte bancaire.</p>
        </div>
        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Restaurant
          </legend>
          <Input
            placeholder="Nom du restaurant"
            value={f.nom_restaurant}
            onChange={maj("nom_restaurant")}
            required
          />
          <Input placeholder="Téléphone" value={f.telephone} onChange={maj("telephone")} />
          <Input placeholder="Adresse / quartier" value={f.adresse} onChange={maj("adresse")} />
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Votre compte gérant
          </legend>
          <Input
            placeholder="Nom complet"
            value={f.nom_complet}
            onChange={maj("nom_complet")}
            required
          />
          <Input
            type="email"
            placeholder="E-mail"
            value={f.email}
            onChange={maj("email")}
            required
            autoComplete="email"
          />
          <Input
            type="password"
            placeholder="Mot de passe (8 caractères min.)"
            value={f.mot_de_passe}
            onChange={maj("mot_de_passe")}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </fieldset>
        <Button type="submit" className="w-full rounded-2xl" disabled={envoi}>
          {envoi ? "Création…" : "Créer mon restaurant"}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Déjà inscrit ?{" "}
          <Link to="/auth" className="underline">
            Connexion
          </Link>
        </p>
      </form>
    </div>
  );
}
