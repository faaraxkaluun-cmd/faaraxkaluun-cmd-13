import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { BellRing, ChefHat, QrCode, Smartphone, Users, Wallet, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { InstallAppButton } from "@/components/InstallAppButton";
import { FORMULES } from "@/lib/abonnement";

const lireContexteAccueil = createServerFn({ method: "GET" }).handler(() => ({
  origin: (process.env["APP_URL"] ?? "").replace(/\/$/, ""),
  annee: new Date().getUTCFullYear(),
}));

export const Route = createFileRoute("/")({
  loader: () => lireContexteAccueil(),
  head: ({ loaderData }) => {
    const base = loaderData?.origin ?? "";
    const imageUrl = base ? `${base}/icon-512.png` : "/icon-512.png";
    return {
      meta: [
        { title: "Speedy Menu Pro — Menu QR pour restaurants à Djibouti" },
        {
          name: "description",
          content:
            "Créez le menu QR de votre restaurant en 5 minutes : commandes à table en temps réel, cuisine, caisse et paiements D-Money, Waafi ou espèces.",
        },
        { property: "og:title", content: "Speedy Menu Pro — Menu QR pour restaurants à Djibouti" },
        {
          property: "og:description",
          content:
            "Commandes à table en temps réel, écran cuisine, caisse et paiements mobiles D-Money et Waafi. Essai gratuit.",
        },
        { property: "og:type", content: "website" },
        ...(base ? [{ property: "og:url", content: `${base}/` }] : []),
        { property: "og:image", content: imageUrl },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: "Speedy Menu Pro — Menu QR pour restaurants à Djibouti" },
        {
          name: "twitter:description",
          content: "Commandes à table, écran cuisine, caisse et paiements mobiles. Essai gratuit.",
        },
        { name: "twitter:image", content: imageUrl },
      ],
      links: [...(base ? [{ rel: "canonical", href: `${base}/` }] : [])],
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
  return (
    <div className="min-h-screen bg-background">
      <header className="texture-grain relative overflow-hidden bg-sidebar text-sidebar-foreground">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <span className="font-display text-xl font-extrabold">Speedy Menu Pro</span>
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
            <h2 className="font-display text-3xl font-extrabold">Tarifs simples</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Commencez gratuitement, sans engagement.
            </p>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {FORMULES.map((f, i) => (
                <div
                  key={f.nom}
                  className={`rounded-3xl border bg-card p-6 ${i === 1 ? "border-primary shadow-lg" : ""}`}
                >
                  <h3 className="font-display text-xl font-bold">{f.nom}</h3>
                  <p className="mt-3">
                    <span className="font-display text-3xl font-extrabold">{f.prix}</span>{" "}
                    <span className="text-sm text-muted-foreground">{f.duree}</span>
                  </p>
                  <ul className="mt-5 space-y-2 text-sm">
                    {f.points.map((p) => (
                      <li key={p} className="flex gap-2">
                        <Check className="size-4 shrink-0 text-primary" /> {p}
                      </li>
                    ))}
                  </ul>
                  <Button
                    asChild
                    className="mt-6 w-full rounded-2xl"
                    variant={i === 1 ? "default" : "outline"}
                  >
                    <Link to="/inscription">Commencer</Link>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 text-center text-xs text-muted-foreground">
        © {annee} Speedy Menu Pro — Djibouti
      </footer>
    </div>
  );
}
