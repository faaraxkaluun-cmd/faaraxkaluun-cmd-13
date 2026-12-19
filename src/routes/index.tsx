import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { BellRing, ChefHat, QrCode, Smartphone, Users, Wallet, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { InstallAppButton } from "@/components/InstallAppButton";
import {
  DUREE_ESSAI_JOURS,
  TARIFS_FORFAITS,
  WHATSAPP_DALBO_QR_AFFICHE,
  type CycleAbonnement,
} from "@/lib/abonnement";
import { formatFdj } from "@/lib/menu";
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

const ATOUTS = [
  {
    icone: QrCode,
    titre: "Menu QR par table",
    texte: "Vos clients scannent, choisissent et commandent sans attendre.",
  },
  {
    icone: BellRing,
    titre: "Commandes en direct",
    texte: "Chaque commande arrive instantanément avec une alerte sonore.",
  },
  {
    icone: ChefHat,
    titre: "Écran cuisine",
    texte: "Nouvelles, en préparation, prêtes : la cuisine suit tout d'un coup d'œil.",
  },
  {
    icone: Users,
    titre: "Équipe et rôles",
    texte: "Serveurs, cuisine, caissiers : chacun son espace et ses droits.",
  },
  {
    icone: Smartphone,
    titre: "D-Money & Waafi",
    texte: "Paiement mobile ou espèces, avec reçus vérifiables.",
  },
  {
    icone: Wallet,
    titre: "Caisse simple",
    texte: "Encaissez et suivez ce qui reste à payer en temps réel.",
  },
];

function Accueil() {
  const { annee } = Route.useLoaderData();
  const [cycle, setCycle] = useState<CycleAbonnement>("mensuel");
  const annuel = cycle === "annuel";
  return (
    <div className="min-h-screen bg-background">
      <header className="texture-grain relative overflow-hidden bg-sidebar text-sidebar-foreground">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <span className="font-display text-xl font-extrabold">Dalbo QR</span>
          <div className="flex items-center gap-2">
            <InstallAppButton
              variant="outline"
              className="hidden sm:inline-flex border-sidebar-foreground/30 bg-transparent text-sidebar-foreground hover:bg-sidebar-accent"
            />
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="text-sidebar-foreground hover:bg-sidebar-accent"
            >
              <Link to="/auth">Connexion</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/inscription">Essai gratuit</Link>
            </Button>
          </div>
        </nav>
        <div className="mx-auto max-w-6xl px-5 pb-20 pt-10 md:pt-16">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-sidebar-primary">
            Pour les restaurants de Djibouti
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-tight md:text-6xl">
            Le menu QR qui fait tourner tout votre restaurant.
          </h1>
          <p className="mt-5 max-w-xl text-base text-sidebar-foreground/75">
            Carte digitale, commandes à table, cuisine, service et caisse synchronisés en temps
            réel. Prix en FDJ, paiements D-Money, Waafi ou espèces.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="rounded-2xl">
              <Link to="/inscription">Créer mon restaurant</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-2xl border-sidebar-foreground/30 bg-transparent text-sidebar-foreground hover:bg-sidebar-accent"
            >
              <Link to="/r/$slug" params={{ slug: "chez-ber-lula" }} search={{ table: 5 }}>
                Voir une démo
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-4 px-5 py-16 sm:grid-cols-2 lg:grid-cols-3">
          {ATOUTS.map((a) => (
            <div key={a.titre} className="rounded-3xl border bg-card p-6">
              <a.icone className="size-6 text-primary" />
              <h2 className="mt-4 font-display text-lg font-bold">{a.titre}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{a.texte}</p>
            </div>
          ))}
        </section>

        <section className="bg-muted/50 py-16" id="tarifs">
          <div className="mx-auto max-w-6xl px-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-display text-3xl font-extrabold">Tarifs simples</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Commencez gratuitement pendant {DUREE_ESSAI_JOURS} jours, sans carte bancaire ni
                  engagement.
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
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    !annuel
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Mensuel
                </button>
                <button
                  type="button"
                  onClick={() => setCycle("annuel")}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    annuel
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Annuel
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      annuel
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-primary/10 text-primary"
                    }`}
                  >
                    2 mois offerts
                  </span>
                </button>
              </div>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {/* Essai gratuit */}
              <div className="flex flex-col rounded-3xl border bg-card p-6">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-bold">Essai</h3>
                  <Badge variant="secondary">Sans engagement</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Testez Dalbo QR en conditions réelles avant de vous abonner.
                </p>
                <p className="mt-4">
                  <span className="font-display text-3xl font-extrabold">Gratuit</span>{" "}
                  <span className="text-sm text-muted-foreground">{DUREE_ESSAI_JOURS} jours</span>
                </p>
                <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                  {[
                    `Accès complet pendant ${DUREE_ESSAI_JOURS} jours`,
                    "Menu QR illimité & QR codes par table",
                    "Commandes à table, cuisine, salle et caisse",
                    "Paiements D-Money, Waafi & espèces",
                  ].map((p) => (
                    <li key={p} className="flex gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
                <Button asChild className="mt-6 w-full rounded-2xl" variant="outline">
                  <Link to="/inscription">Démarrer l'essai gratuit</Link>
                </Button>
              </div>

              {/* Essentiel & Pro */}
              {(["essentiel", "pro"] as const).map((id) => {
                const f = TARIFS_FORFAITS[id];
                const prix = annuel ? f.prixAnnuel : f.prixMensuel;
                const estPro = id === "pro";
                return (
                  <div
                    key={f.id}
                    className={`flex flex-col rounded-3xl border bg-card p-6 ${
                      estPro ? "border-primary shadow-lg ring-1 ring-primary/20" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-xl font-bold">{f.nom}</h3>
                      {estPro ? <Badge>Recommandé</Badge> : null}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{f.sousTitre}</p>
                    <div className="mt-4">
                      <p>
                        <span className="font-display text-3xl font-extrabold">
                          {formatFdj(prix)}
                        </span>{" "}
                        <span className="text-sm text-muted-foreground">
                          {annuel ? "/ an" : "/ mois"}
                        </span>
                      </p>
                      {annuel ? (
                        <p className="mt-2 inline-block rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          {f.badgeAnnuel}
                        </p>
                      ) : (
                        <p className="mt-2 text-xs text-muted-foreground">
                          Ou {formatFdj(f.prixAnnuel)}/an (2 mois offerts)
                        </p>
                      )}
                    </div>
                    <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                      {f.points.map((p) => (
                        <li key={p} className="flex gap-2">
                          <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                    <Button
                      asChild
                      className="mt-6 w-full rounded-2xl"
                      variant={estPro ? "default" : "outline"}
                    >
                      <Link to="/inscription">Choisir {f.nom}</Link>
                    </Button>
                  </div>
                );
              })}
            </div>

            <p className="mt-6 text-center text-xs text-muted-foreground">
              Paiement par D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay ou espèces · Activation
              rapide sur WhatsApp au <strong>{WHATSAPP_DALBO_QR_AFFICHE}</strong>.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 text-center text-xs text-muted-foreground">
        © {annee} Dalbo QR — Djibouti
      </footer>
    </div>
  );
}
