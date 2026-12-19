import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Printer, QrCode } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatFdj, type Categorie, type Plat } from "@/lib/menu";
import { OG_IMAGE_META, OG_IMAGE_URL, SITE_NAME, urlCanonique } from "@/lib/seo";

export const Route = createFileRoute("/r/$slug/carte")({
  head: ({ params }) => {
    const canonical = urlCanonique(`/r/${encodeURIComponent(params.slug)}/carte`);
    const titre = "Carte imprimable par catégorie — Dalbo QR";
    const description =
      "Version imprimable (PDF) de la carte du restaurant : entrées, plats, grillades, desserts et boissons avec prix en FDJ, pour les serveurs et les clients sur place.";
    return {
      meta: [
        { title: titre },
        { name: "description", content: description },
        { property: "og:title", content: "Carte imprimable — Dalbo QR" },
        {
          property: "og:description",
          content:
            "Menu complet par catégorie, prêt à imprimer ou à enregistrer en PDF. Prix en FDJ.",
        },
        { property: "og:site_name", content: SITE_NAME },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        ...OG_IMAGE_META,
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: "Carte imprimable — Dalbo QR" },
        {
          name: "twitter:description",
          content:
            "Menu complet par catégorie, prêt à imprimer ou à enregistrer en PDF. Prix en FDJ.",
        },
        { name: "twitter:image", content: OG_IMAGE_URL },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: CarteImprimable,
});

function CarteImprimable() {
  const { slug } = Route.useParams();
  const [nomResto, setNomResto] = useState("");
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [plats, setPlats] = useState<Plat[]>([]);
  const [chargement, setChargement] = useState(true);
  const [seulementDisponibles, setSeulementDisponibles] = useState(true);

  useEffect(() => {
    let actif = true;
    (async () => {
      const { data: r } = await supabase
        .from("restaurants")
        .select("id, nom")
        .eq("slug", slug)
        .maybeSingle();
      if (!r) {
        setChargement(false);
        return;
      }
      setNomResto(r.nom);
      const [rc, rp] = await Promise.all([
        supabase.from("categories").select("*").eq("restaurant_id", r.id).order("ordre"),
        supabase.from("plats").select("*").eq("restaurant_id", r.id).order("ordre"),
      ]);
      if (!actif) return;
      setCategories((rc.data ?? []) as Categorie[]);
      setPlats((rp.data ?? []) as Plat[]);
      setChargement(false);
    })();
    return () => {
      actif = false;
    };
  }, [slug]);

  const [dateImpression, setDateImpression] = useState("");

  useEffect(() => {
    setDateImpression(
      new Date().toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }),
    );
  }, []);

  return (
    <div className="min-h-screen bg-muted/40 print:bg-white">
      <header className="border-b bg-sidebar text-sidebar-foreground print:hidden">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <div>
            <Link
              to="/r/$slug"
              params={{ slug }}
              search={{ table: undefined }}
              className="inline-flex items-center gap-1 text-xs text-sidebar-foreground/60 hover:text-sidebar-primary"
            >
              <ArrowLeft className="size-3.5" /> Vue client
            </Link>
            <h1 className="mt-1 text-2xl font-extrabold">Carte imprimable</h1>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-sidebar-foreground/70">
              <input
                type="checkbox"
                checked={seulementDisponibles}
                onChange={(e) => setSeulementDisponibles(e.target.checked)}
                className="size-3.5 accent-current"
              />
              Masquer les plats épuisés
            </label>
            <Button size="sm" onClick={() => window.print()}>
              <Printer className="size-4" /> Imprimer / PDF
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-8 print:max-w-none print:px-0 print:py-0">
        <article className="carte-deco relative rounded-xl bg-card p-3 shadow-sm print:rounded-none print:p-0 print:shadow-none">
          <div className="rounded-lg border-[3px] border-double border-primary/70 p-8 sm:p-12 print:p-10">
            <div className="text-center">
              <p className="text-xs uppercase tracking-[0.4em] text-primary">✦ Restaurant ✦</p>
              <h2 className="mt-3 font-display text-5xl font-extrabold tracking-tight">
                {nomResto}
              </h2>
              <div className="mx-auto mt-4 flex max-w-xs items-center gap-3 text-primary">
                <span className="h-px flex-1 bg-primary/50" />
                <QrCode className="size-4" />
                <span className="h-px flex-1 bg-primary/50" />
              </div>
              <p className="mt-3 font-display text-lg italic text-muted-foreground">La Carte</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Prix en francs djiboutiens (FDJ)
                {dateImpression ? ` — mise à jour du ${dateImpression}` : ""}
              </p>
            </div>

            {chargement ? (
              <div className="space-y-3 pt-8">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            ) : (
              <div className="pt-10 sm:columns-2 sm:gap-12 print:columns-2 print:gap-10">
                {categories.map((cat) => {
                  const liste = plats
                    .filter((p) => p.categorie_id === cat.id)
                    .filter((p) => (seulementDisponibles ? p.disponible : true));
                  if (liste.length === 0) return null;
                  return (
                    <section key={cat.id} className="mb-9 break-inside-avoid">
                      <h3 className="text-center font-display text-xl font-bold uppercase tracking-[0.2em] text-primary">
                        {cat.nom}
                      </h3>
                      <p className="mb-4 text-center text-xs text-primary/60">~ ✦ ~</p>
                      {cat.description && (
                        <p className="-mt-2 mb-3 text-center text-xs italic text-muted-foreground">
                          {cat.description}
                        </p>
                      )}
                      <ul className="space-y-3">
                        {liste.map((plat) => (
                          <li key={plat.id} className="break-inside-avoid">
                            <div className="flex items-baseline gap-2">
                              <span className="font-display font-semibold">
                                {plat.nom}
                                {!plat.disponible && (
                                  <span className="ml-2 text-xs font-normal uppercase text-muted-foreground">
                                    (épuisé)
                                  </span>
                                )}
                              </span>
                              <span
                                aria-hidden
                                className="min-w-6 flex-1 translate-y-[-3px] border-b border-dotted border-primary/40"
                              />
                              <span className="font-semibold tabular-nums text-primary">
                                {formatFdj(plat.prix_fdj)}
                              </span>
                            </div>
                            {plat.description && (
                              <p className="mt-0.5 max-w-[88%] text-xs italic text-muted-foreground">
                                {plat.description}
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </div>
            )}

            <footer className="mt-6 border-t border-primary/30 pt-4 text-center text-xs text-muted-foreground">
              ✦ Scannez le QR code sur votre table pour commander et payer en D-Money, Waafi, CAC
              Pay, SabaPay, EAB, BCI Pay ou espèces ✦
            </footer>
          </div>
        </article>
      </main>
    </div>
  );
}
