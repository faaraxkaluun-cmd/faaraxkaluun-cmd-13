import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { configurationRequise, creerPremierAdmin } from "@/lib/bootstrap.functions";
import { ACCUEIL_PAR_ROLE, MESSAGE_COMPTE_BLOQUE, type Role } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Connexion — Espace restaurant | Dalbo QR" },
      {
        name: "description",
        content: "Connexion du personnel : administration, serveurs, cuisine et caisse.",
      },
      { property: "og:title", content: "Connexion — Espace restaurant" },
      { property: "og:description", content: "Accès sécurisé pour le personnel du restaurant." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PageConnexion,
});

function supabaseConfigureCoteClient(): boolean {
  const url = import.meta.env["VITE_SUPABASE_URL"];
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  return Boolean(
    typeof url === "string" &&
    url.startsWith("http") &&
    typeof key === "string" &&
    key.trim().length > 0,
  );
}

async function destinationPourUtilisateur(): Promise<string | null> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return null;
  const { data: p } = await supabase
    .from("profiles")
    .select("role, actif, approuve_par_gerant")
    .eq("user_id", u.user.id)
    .maybeSingle();
  if (!p || !p.actif || p.approuve_par_gerant === false) {
    await supabase.auth.signOut();
    throw new Error(MESSAGE_COMPTE_BLOQUE);
  }
  return ACCUEIL_PAR_ROLE[p.role as Role];
}

function PageConnexion() {
  const { t } = useI18n();
  const [raison, setRaison] = useState<string | null>(null);
  const navigate = useNavigate();
  const verifierConfig = useServerFn(configurationRequise);
  const creerAdmin = useServerFn(creerPremierAdmin);
  const [premiere, setPremiere] = useState(false);
  const [vue, setVue] = useState<"connexion" | "oubli" | "otp">("connexion");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [mdp, setMdp] = useState("");
  const [otp, setOtp] = useState("");
  const [nouveauMdp, setNouveauMdp] = useState("");
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setRaison(new URLSearchParams(window.location.search).get("raison"));
    }
    void verifierConfig()
      .then((r) => setPremiere(r.requise))
      .catch(() => {});
    void destinationPourUtilisateur()
      .then((d) => {
        if (d) void navigate({ to: d, replace: true });
      })
      .catch(() => {});
  }, [navigate, verifierConfig]);

  async function envoyerReset() {
    if (!supabaseConfigureCoteClient()) {
      throw new Error(
        "Supabase n'est pas connecté dans cet environnement (mode démo local) : aucun e-mail ne peut être envoyé ici.",
      );
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      if (error.message.toLowerCase().includes("rate limit")) {
        throw new Error(
          "Limite d'envoi d'e-mails Supabase atteinte. Patientez ou configurez un SMTP personnalisé dans Supabase.",
        );
      }
      throw error;
    }
    toast.success("Vérifiez votre boîte mail (et les spams) : code OTP ou lien envoyé.");
    setVue("otp");
  }

  async function soumettre(e: React.FormEvent) {
    e.preventDefault();
    setEnvoi(true);
    try {
      if (vue === "oubli") {
        await envoyerReset();
        return;
      }
      if (vue === "otp") {
        const { error: otpError } = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: otp.trim(),
          type: "recovery",
        });
        if (otpError) {
          throw new Error("Code OTP invalide ou expiré. Vérifiez le code reçu par e-mail.");
        }
        const { error: updateError } = await supabase.auth.updateUser({
          password: nouveauMdp,
        });
        if (updateError) throw updateError;
        toast.success("Mot de passe mis à jour. Connectez-vous.");
        setOtp("");
        setNouveauMdp("");
        setMdp("");
        setVue("connexion");
        return;
      }
      if (premiere) {
        await creerAdmin({ data: { nom_complet: nom, email, mot_de_passe: mdp } });
        setPremiere(false);
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: mdp,
      });
      if (error) {
        throw new Error(
          error.message.toLowerCase().includes("not confirmed")
            ? "Confirmez d'abord votre adresse e-mail via le lien reçu par mail."
            : "E-mail ou mot de passe incorrect.",
        );
      }
      const dest = await destinationPourUtilisateur();
      if (dest) navigate({ to: dest, replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Connexion impossible.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="texture-grain grid min-h-screen place-items-center bg-sidebar px-4 py-8 text-sidebar-foreground">
      <form
        onSubmit={soumettre}
        className="w-full max-w-sm space-y-4 rounded-3xl border border-border/60 bg-card p-6 text-card-foreground shadow-2xl sm:p-7"
      >
        <div className="flex items-center justify-between gap-2">
          <Link to="/" className="text-xs text-muted-foreground underline underline-offset-4">
            ← {t.auth.backHome}
          </Link>
          <LanguageSwitcher variant="light" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-extrabold">
            {vue === "oubli"
              ? t.auth.titleForgot
              : vue === "otp"
                ? t.auth.titleOtp
                : premiere
                  ? t.auth.titleFirstAdmin
                  : t.auth.titleLogin}
          </h1>
          {premiere && vue === "connexion" ? (
            <p className="mt-1 text-xs text-muted-foreground">{t.auth.firstAdminHint}</p>
          ) : null}
          {vue === "otp" ? (
            <p className="mt-1 text-xs text-muted-foreground">
              {t.auth.otpHint} <strong>{email}</strong>
            </p>
          ) : null}
        </div>
        {raison === "bloque" && vue === "connexion" ? (
          <div
            role="alert"
            className="rounded-2xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
          >
            {MESSAGE_COMPTE_BLOQUE}
          </div>
        ) : null}
        {premiere && vue === "connexion" ? (
          <Input
            className="h-11 rounded-xl"
            placeholder={t.auth.fullName}
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            required
          />
        ) : null}
        <Input
          className="h-11 rounded-xl"
          type="email"
          placeholder={t.auth.email}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={vue === "otp"}
          autoComplete="email"
        />
        {vue === "connexion" ? (
          <Input
            className="h-11 rounded-xl"
            type="password"
            placeholder={t.auth.password}
            value={mdp}
            onChange={(e) => setMdp(e.target.value)}
            required
            minLength={premiere ? 8 : undefined}
            autoComplete="current-password"
          />
        ) : null}
        {vue === "otp" ? (
          <>
            <Input
              className="h-11 rounded-xl"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder={t.auth.otpCode}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
            />
            <Input
              className="h-11 rounded-xl"
              type="password"
              minLength={8}
              required
              placeholder={t.auth.newPassword}
              value={nouveauMdp}
              onChange={(e) => setNouveauMdp(e.target.value)}
              autoComplete="new-password"
            />
          </>
        ) : null}
        <Button
          type="submit"
          className="min-h-[44px] w-full rounded-2xl transition-all duration-200 active:scale-[0.98]"
          disabled={envoi}
        >
          {envoi
            ? t.auth.pleaseWait
            : vue === "oubli"
              ? t.auth.sendCode
              : vue === "otp"
                ? t.auth.validatePassword
                : premiere
                  ? t.auth.createAndLogin
                  : t.auth.submitLogin}
        </Button>
        {vue === "otp" ? (
          <button
            type="button"
            disabled={envoi}
            className="w-full text-center text-xs text-muted-foreground underline"
            onClick={() => {
              setEnvoi(true);
              void envoyerReset()
                .catch((err) =>
                  toast.error(err instanceof Error ? err.message : "Renvoi impossible."),
                )
                .finally(() => setEnvoi(false));
            }}
          >
            {t.auth.resendCode}
          </button>
        ) : null}
        {!premiere ? (
          <button
            type="button"
            className="w-full text-center text-xs text-muted-foreground underline"
            onClick={() => setVue(vue === "connexion" ? "oubli" : "connexion")}
          >
            {vue === "connexion" ? t.auth.forgotPassword : t.auth.backToLogin}
          </button>
        ) : null}
        <p className="text-center text-xs text-muted-foreground">
          {t.auth.newRestaurantPrompt}{" "}
          <Link to="/inscription" className="font-medium underline">
            {t.auth.createAccount}
          </Link>
        </p>
      </form>
    </div>
  );
}
