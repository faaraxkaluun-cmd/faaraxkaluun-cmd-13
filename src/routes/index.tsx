import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { BellRing, ChefHat, QrCode, Smartphone, Users, Wallet, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { InstallAppButton } from "@/components/InstallAppButton";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import {
  DUREE_ESSAI_JOURS,
  TARIFS_FORFAITS,
  WHATSAPP_DALBO_QR_AFFICHE,
  type CycleAbonnement,
} from "@/lib/abonnement";
import { formatFdj } from "@/lib/menu";
import { useI18n } from "@/lib/i18n";
import { OG_IMAGE_META, OG_IMAGE_URL, SITE_NAME, SITE_URL, urlCanonique } from "@/lib/seo";

const TITRE_ACCUEIL = "Dalbo QR — Menu QR & Caisse pour restaurants à Djibouti";
const DESCRIPTION_ACCUEIL =
  "Créez le menu QR de votre restaurant en 5 minutes : commandes à table en temps réel, cuisine, caisse, tickets et paiements D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay ou espèces.";

const DONNEES_APPLICATION = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: SITE_NAME,
  url: SITE_URL,
  image: OG_IMAGE_URL,
  applicationCategory: "BusinessApplication",
  operatingSystem: "All",
  areaServed: "DJ",
  inLanguage: "fr",
  description: DESCRIPTION_ACCUEIL,
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "DJF",
  },
};

const lireContexteAccueil = createServerFn({ method: "GET" }).handler(() => ({
  annee: new Date().getUTCFullYear(),
}));

export const Route = createFileRoute("/")({
  loader: () => lireContexteAccueil(),
  head: () => {
    const canonical = urlCanonique("/");
    return {
      meta: [
        { title: TITRE_ACCUEIL },
        { name: "description", content: DESCRIPTION_ACCUEIL },
        { property: "og:title", content: TITRE_ACCUEIL },
        { property: "og:description", content: DESCRIPTION_ACCUEIL },
        { property: "og:site_name", content: SITE_NAME },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        ...OG_IMAGE_META,
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: TITRE_ACCUEIL },
        { name: "twitter:description", content: DESCRIPTION_ACCUEIL },
        { name: "twitter:image", content: OG_IMAGE_URL },
      ],
      links: [{ rel: "canonical", href: canonical }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify(DONNEES_APPLICATION),
        },
      ],
    };
  },
  component: Accueil,
});

function Accueil() {
  const { annee } = Route.useLoaderData();
  const { t } = useI18n();
  const [cycle, setCycle] = useState<CycleAbonnement>("mensuel");
  const annuel = cycle === "annuel";

  const atouts = [
    { icone: QrCode, titre: t.landing.features.qrTitle, texte: t.landing.features.qrText },
    { icone: BellRing, titre: t.landing.features.liveTitle, texte: t.landing.features.liveText },
    {
      icone: ChefHat,
      titre: t.landing.features.kitchenTitle,
      texte: t.landing.features.kitchenText,
    },
    { icone: Users, titre: t.landing.features.teamTitle, texte: t.landing.features.teamText },
    { icone: Smartphone, titre: t.landing.features.payTitle, texte: t.landing.features.payText },
    { icone: Wallet, titre: t.landing.features.cashTitle, texte: t.landing.features.cashText },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="texture-grain relative overflow-hidden bg-sidebar text-sidebar-foreground">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-[-10%] h-72 w-72 rounded-full bg-primary/25 blur-3xl"
        />
        <nav className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
          <span className="font-display text-xl font-extrabold tracking-tight">Dalbo QR</span>
          <div className="flex flex-wrap items-center gap-2">
            <LanguageSwitcher variant="dark" />
            <InstallAppButton
              variant="outline"
              className="hidden border-sidebar-foreground/30 bg-transparent text-sidebar-foreground hover:bg-sidebar-accent md:inline-flex"
            />
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="min-h-[40px] text-sidebar-foreground hover:bg-sidebar-accent active:scale-[0.98]"
            >
              <Link to="/auth">{t.common.login}</Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="min-h-[40px] rounded-xl shadow-sm transition-all duration-200 active:scale-[0.98]"
            >
              <Link to="/inscription">{t.common.freeTrial}</Link>
            </Button>
          </div>
        </nav>
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 md:pb-24 md:pt-14">
          <p className="inline-flex items-center gap-2 rounded-full border border-sidebar-primary/30 bg-sidebar-accent/60 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-sidebar-primary">
            {t.landing.heroEyebrow}
          </p>
          <h1 className="mt-5 max-w-3xl font-display text-3xl font-extrabold leading-[1.12] sm:text-5xl md:text-6xl">
            {t.landing.heroTitle}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-sidebar-foreground/80 sm:text-lg">
            {t.landing.heroSubtitle}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button
              asChild
              size="lg"
              className="min-h-[48px] rounded-2xl px-7 text-base font-semibold shadow-lg transition-all duration-200 active:scale-[0.98]"
            >
              <Link to="/inscription">{t.common.createRestaurant}</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="min-h-[48px] rounded-2xl border-sidebar-foreground/30 bg-transparent px-7 text-base font-semibold text-sidebar-foreground transition-all duration-200 hover:bg-sidebar-accent active:scale-[0.98]"
            >
              <Link to="/r/$slug" params={{ slug: "chez-ber-lula" }} search={{ table: 5 }}>
                {t.common.seeDemo}
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-4 px-4 py-14 sm:grid-cols-2 sm:px-6 md:gap-5 md:py-18 lg:grid-cols-3">
          {atouts.map((a) => (
            <div
              key={a.titre}
              className="group rounded-3xl border bg-card p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-transform duration-200 group-hover:scale-105">
                <a.icone className="size-5" />
              </span>
              <h2 className="mt-4 font-display text-lg font-bold">{a.titre}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{a.texte}</p>
            </div>
          ))}
        </section>

        <section className="bg-muted/50 py-14 md:py-20" id="tarifs">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
                  {t.landing.pricingTitle}
                </h2>
                <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                  {t.landing.pricingSubtitle}
                </p>
              </div>
              <div
                role="group"
                aria-label="Choisir la facturation"
                className="inline-flex w-fit items-center rounded-full border bg-card p-1 shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setCycle("mensuel")}
                  className={`min-h-[40px] rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 active:scale-[0.98] ${
                    !annuel
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.common.monthly}
                </button>
                <button
                  type="button"
                  onClick={() => setCycle("annuel")}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 active:scale-[0.98] ${
                    annuel
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.common.annual}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      annuel
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-primary/10 text-primary"
                    }`}
                  >
                    {t.common.twoMonthsFree}
                  </span>
                </button>
              </div>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {/* Essai gratuit */}
              <div className="flex flex-col rounded-3xl border bg-card p-6 shadow-sm transition-all duration-200 hover:shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-bold">{t.landing.trialName}</h3>
                  <Badge variant="secondary">{t.common.noCommitment}</Badge>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">{t.landing.trialDesc}</p>
                <p className="mt-5">
                  <span className="font-display text-3xl font-extrabold">{t.common.free}</span>{" "}
                  <span className="text-sm text-muted-foreground">
                    {DUREE_ESSAI_JOURS} {t.common.days}
                  </span>
                </p>
                <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                  {t.landing.trialPoints.map((p) => (
                    <li key={p} className="flex gap-2.5">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  asChild
                  className="mt-7 min-h-[44px] w-full rounded-2xl transition-all duration-200 active:scale-[0.98]"
                  variant="outline"
                >
                  <Link to="/inscription">{t.landing.trialCta}</Link>
                </Button>
              </div>

              {/* Essentiel & Pro */}
              {(["essentiel", "pro"] as const).map((id) => {
                const f = TARIFS_FORFAITS[id];
                const prix = annuel ? f.prixAnnuel : f.prixMensuel;
                const estPro = id === "pro";
                const nom = estPro ? t.landing.proName : t.landing.essentialName;
                const desc = estPro ? t.landing.proDesc : t.landing.essentialDesc;
                const badgeAnnuel = estPro
                  ? t.landing.proBadgeAnnual
                  : t.landing.essentialBadgeAnnual;
                const points = estPro ? t.landing.proPoints : t.landing.essentialPoints;
                const cta = estPro ? t.landing.proCta : t.landing.essentialCta;
                return (
                  <div
                    key={f.id}
                    className={`flex flex-col rounded-3xl border bg-card p-6 transition-all duration-200 ${
                      estPro
                        ? "border-primary shadow-xl ring-2 ring-primary/15 md:-translate-y-1"
                        : "shadow-sm hover:shadow-md"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-xl font-bold">{nom}</h3>
                      {estPro ? <Badge>{t.common.recommended}</Badge> : null}
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">{desc}</p>
                    <div className="mt-5">
                      <p>
                        <span className="font-display text-3xl font-extrabold tabular-nums">
                          {formatFdj(prix)}
                        </span>{" "}
                        <span className="text-sm text-muted-foreground">
                          {annuel ? t.common.perYear : t.common.perMonth}
                        </span>
                      </p>
                      {annuel ? (
                        <p className="mt-2 inline-block rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          {badgeAnnuel}
                        </p>
                      ) : (
                        <p className="mt-2 text-xs text-muted-foreground">
                          {t.landing.orAnnualPrefix} {formatFdj(f.prixAnnuel)} {t.common.perYear} (
                          {t.common.twoMonthsFree})
                        </p>
                      )}
                    </div>
                    <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                      {points.map((p) => (
                        <li key={p} className="flex gap-2.5">
                          <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                    <Button
                      asChild
                      className="mt-7 min-h-[44px] w-full rounded-2xl transition-all duration-200 active:scale-[0.98]"
                      variant={estPro ? "default" : "outline"}
                    >
                      <Link to="/inscription">{cta}</Link>
                    </Button>
                  </div>
                );
              })}
            </div>

            <p className="mt-7 text-center text-xs text-muted-foreground">
              {t.landing.paymentNote} · {t.landing.whatsappActivation}{" "}
              <strong dir="ltr">{WHATSAPP_DALBO_QR_AFFICHE}</strong>.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 text-center text-xs text-muted-foreground">
        © {annee} {t.landing.footer}
      </footer>
    </div>
  );
}
