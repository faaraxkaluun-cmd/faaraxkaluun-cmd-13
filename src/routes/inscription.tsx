import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { inscrireRestaurant } from "@/lib/inscription.functions";
import { useI18n } from "@/lib/i18n";
import { OG_IMAGE_META, OG_IMAGE_URL, SITE_NAME, urlCanonique } from "@/lib/seo";

const TITRE_INSCRIPTION = "Créer mon restaurant — Dalbo QR";
const DESCRIPTION_INSCRIPTION =
  "Inscrivez votre restaurant et lancez votre menu QR en quelques minutes. Essai gratuit.";

export const Route = createFileRoute("/inscription")({
  head: () => {
    const canonical = urlCanonique("/inscription");
    return {
      meta: [
        { title: TITRE_INSCRIPTION },
        { name: "description", content: DESCRIPTION_INSCRIPTION },
        { property: "og:title", content: TITRE_INSCRIPTION },
        { property: "og:description", content: DESCRIPTION_INSCRIPTION },
        { property: "og:site_name", content: SITE_NAME },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        ...OG_IMAGE_META,
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: TITRE_INSCRIPTION },
        { name: "twitter:description", content: DESCRIPTION_INSCRIPTION },
        { name: "twitter:image", content: OG_IMAGE_URL },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: Inscription,
});

function Inscription() {
  const { t } = useI18n();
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
      <div className="texture-grain grid min-h-screen place-items-center bg-sidebar px-4 py-10 text-sidebar-foreground">
        <div className="w-full max-w-md space-y-4 rounded-3xl border border-border/60 bg-card p-6 text-center text-card-foreground shadow-2xl sm:p-7">
          <div className="flex justify-end">
            <LanguageSwitcher variant="light" />
          </div>
          <h1 className="font-display text-2xl font-extrabold">{t.inscription.successTitle}</h1>
          <p className="text-sm text-muted-foreground">
            <strong>{succes.email}</strong> —{" "}
            <Link to="/auth" className="font-medium underline">
              /auth
            </Link>
          </p>
          {succes.confirmationRequise ? (
            <p className="text-xs text-muted-foreground">
              Si la confirmation par e-mail est activée, un lien d'activation vous a été envoyé :
              pensez à vérifier vos courriers indésirables (spams) avant de vous connecter.
            </p>
          ) : null}
          <Button
            className="min-h-[44px] w-full rounded-2xl transition-all duration-200 active:scale-[0.98]"
            onClick={() => void navigate({ to: "/auth" })}
          >
            {t.inscription.goToLogin}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="texture-grain grid min-h-screen place-items-center bg-sidebar px-4 py-10 text-sidebar-foreground">
      <form
        onSubmit={soumettre}
        className="w-full max-w-md space-y-4 rounded-3xl border border-border/60 bg-card p-6 text-card-foreground shadow-2xl sm:p-7"
      >
        <div className="flex items-center justify-between gap-2">
          <Link to="/" className="text-xs text-muted-foreground underline underline-offset-4">
            ← Dalbo QR
          </Link>
          <LanguageSwitcher variant="light" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-extrabold">{t.inscription.title}</h1>
          <p className="mt-1 text-xs text-muted-foreground">{t.inscription.subtitle}</p>
        </div>
        <fieldset className="space-y-2.5">
          <legend className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t.inscription.restaurantLegend}
          </legend>
          <Input
            className="h-11 rounded-xl"
            placeholder={t.inscription.restaurantName}
            value={f.nom_restaurant}
            onChange={maj("nom_restaurant")}
            required
          />
          <Input
            className="h-11 rounded-xl"
            placeholder={t.inscription.phone}
            value={f.telephone}
            onChange={maj("telephone")}
          />
          <Input
            className="h-11 rounded-xl"
            placeholder={t.inscription.address}
            value={f.adresse}
            onChange={maj("adresse")}
          />
        </fieldset>
        <fieldset className="space-y-2.5">
          <legend className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t.inscription.managerLegend}
          </legend>
          <Input
            className="h-11 rounded-xl"
            placeholder={t.inscription.fullName}
            value={f.nom_complet}
            onChange={maj("nom_complet")}
            required
          />
          <Input
            className="h-11 rounded-xl"
            type="email"
            placeholder={t.inscription.email}
            value={f.email}
            onChange={maj("email")}
            required
            autoComplete="email"
          />
          <Input
            className="h-11 rounded-xl"
            type="password"
            placeholder={t.inscription.passwordMin}
            value={f.mot_de_passe}
            onChange={maj("mot_de_passe")}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </fieldset>
        <Button
          type="submit"
          className="min-h-[44px] w-full rounded-2xl transition-all duration-200 active:scale-[0.98]"
          disabled={envoi}
        >
          {envoi ? t.inscription.creating : t.inscription.submit}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          {t.inscription.alreadyRegistered}{" "}
          <Link to="/auth" className="font-medium underline">
            {t.inscription.login}
          </Link>
        </p>
      </form>
    </div>
  );
}
