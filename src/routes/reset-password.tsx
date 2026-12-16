import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nouveau mot de passe | Speedy Menu Pro" },
      {
        name: "description",
        content: "Choisissez un nouveau mot de passe pour votre compte du personnel.",
      },
      { property: "og:title", content: "Nouveau mot de passe" },
      { property: "og:description", content: "Réinitialisation du mot de passe du personnel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Reinitialiser,
});

function Reinitialiser() {
  const navigate = useNavigate();
  const [mdp, setMdp] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [pret, setPret] = useState(false);
  const [erreurLien, setErreurLien] = useState(false);

  useEffect(() => {
    let actif = true;
    async function preparerSession() {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      const tokenHash = params.get("token_hash");
      const type = params.get("type");
      const code = params.get("code");

      if (tokenHash && type === "recovery") {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: "recovery",
        });
        if (!actif) return;
        if (error) setErreurLien(true);
        else setPret(true);
        return;
      }

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!actif) return;
        if (error) setErreurLien(true);
        else setPret(true);
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (!actif) return;
      if (data.session) {
        setPret(true);
      } else {
        setPret(true);
      }
    }

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        if (actif) {
          setErreurLien(false);
          setPret(true);
        }
      }
    });

    void preparerSession();
    return () => {
      actif = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function soumettre(e: React.FormEvent) {
    e.preventDefault();
    setEnvoi(true);
    const { error } = await supabase.auth.updateUser({ password: mdp });
    setEnvoi(false);
    if (error) {
      toast.error("Lien expiré ou invalide. Recommencez.");
      return;
    }
    toast.success("Mot de passe mis à jour.");
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="grid min-h-screen place-items-center bg-sidebar px-4">
      <form
        onSubmit={soumettre}
        className="w-full max-w-sm space-y-4 rounded-3xl bg-card p-6 shadow-xl"
      >
        <h1 className="font-display text-2xl font-extrabold">Nouveau mot de passe</h1>
        {erreurLien ? (
          <p className="text-sm text-destructive">
            Ce lien de réinitialisation est expiré ou invalide. Demandez un nouveau code.
          </p>
        ) : (
          <>
            <Input
              type="password"
              minLength={8}
              required
              placeholder="Au moins 8 caractères"
              value={mdp}
              onChange={(e) => setMdp(e.target.value)}
              disabled={!pret}
            />
            <Button type="submit" className="w-full rounded-2xl" disabled={envoi || !pret}>
              {pret ? "Enregistrer" : "Vérification…"}
            </Button>
          </>
        )}
        <Link to="/auth" className="block text-center text-xs text-muted-foreground underline">
          Retour à la connexion
        </Link>
      </form>
    </div>
  );
}
