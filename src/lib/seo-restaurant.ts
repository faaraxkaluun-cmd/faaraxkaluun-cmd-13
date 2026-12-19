import { supabase } from "@/integrations/supabase/client";
import { OG_IMAGE_META, OG_IMAGE_URL, SITE_NAME, SITE_URL, urlCanonique } from "@/lib/seo";

export type MetaRestaurant = {
  nom: string;
  description: string | null;
  adresse: string | null;
  logo_url: string | null;
  photo_url: string | null;
  telephone: string | null;
};

type MetaTag =
  { title: string } | { name: string; content: string } | { property: string; content: string };

function resoudreImageAbsolue(url: string | null | undefined): string | null {
  if (!url) return null;
  const propre = url.trim();
  if (!propre) return null;
  if (propre.startsWith("https://") || propre.startsWith("http://")) return propre;
  if (propre.startsWith("/")) return `${SITE_URL}${propre}`;
  return null;
}

function extraireMetaImage(meta: MetaRestaurant | null | undefined): {
  url: string;
  tags: MetaTag[];
} {
  const imageResto = resoudreImageAbsolue(meta?.logo_url) ?? resoudreImageAbsolue(meta?.photo_url);
  if (imageResto) {
    return {
      url: imageResto,
      tags: [
        { property: "og:image", content: imageResto },
        ...(meta?.nom ? [{ property: "og:image:alt", content: meta.nom }] : []),
      ],
    };
  }
  return {
    url: OG_IMAGE_URL,
    tags: [
      ...OG_IMAGE_META,
      ...(meta?.nom ? [{ property: "og:image:alt", content: meta.nom }] : []),
    ],
  };
}

function clePubliqueSupabase(): { url: string; key: string } | null {
  const envUrl =
    (typeof process !== "undefined" &&
      (process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"])) ||
    (typeof import.meta !== "undefined" ? import.meta.env?.["VITE_SUPABASE_URL"] : undefined);
  const envKey =
    (typeof process !== "undefined" &&
      (process.env["SUPABASE_PUBLISHABLE_KEY"] || process.env["VITE_SUPABASE_PUBLISHABLE_KEY"])) ||
    (typeof import.meta !== "undefined"
      ? import.meta.env?.["VITE_SUPABASE_PUBLISHABLE_KEY"]
      : undefined);

  const url = typeof envUrl === "string" ? envUrl.trim().replace(/\/$/, "") : "";
  const key = typeof envKey === "string" ? envKey.trim() : "";
  if (!url || !key || !url.startsWith("http")) return null;
  return { url, key };
}

function estNouvelleCleSupabase(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function nettoyerLigneRestaurant(
  raw: Partial<MetaRestaurant> | null | undefined,
): MetaRestaurant | null {
  if (!raw || typeof raw.nom !== "string" || !raw.nom.trim()) return null;
  return {
    nom: raw.nom.trim(),
    description:
      typeof raw.description === "string" && raw.description.trim() ? raw.description.trim() : null,
    adresse: typeof raw.adresse === "string" && raw.adresse.trim() ? raw.adresse.trim() : null,
    logo_url: typeof raw.logo_url === "string" && raw.logo_url.trim() ? raw.logo_url.trim() : null,
    photo_url:
      typeof raw.photo_url === "string" && raw.photo_url.trim() ? raw.photo_url.trim() : null,
    telephone:
      typeof raw.telephone === "string" && raw.telephone.trim() ? raw.telephone.trim() : null,
  };
}

/**
 * Charge les métadonnées publiques d'un restaurant pour le SSR (`loader` + `head`).
 * Utilise l'API REST Supabase côté serveur (compatible Node / Vercel SSR et clés `sb_publishable_`),
 * avec repli automatique sur le client Supabase (ou mock local en mode démo).
 */
export async function chargerMetaRestaurant(slug: string): Promise<MetaRestaurant | null> {
  const slugPropre = slug.trim();
  if (!slugPropre) return null;

  if (typeof window === "undefined") {
    const config = clePubliqueSupabase();
    if (config) {
      try {
        const headers: Record<string, string> = {
          apikey: config.key,
          Accept: "application/json",
        };
        if (!estNouvelleCleSupabase(config.key)) {
          headers["Authorization"] = `Bearer ${config.key}`;
        }
        const endpoint = `${config.url}/rest/v1/restaurants?select=nom,description,adresse,logo_url,photo_url,telephone&slug=eq.${encodeURIComponent(slugPropre)}&limit=1`;
        const res = await fetch(endpoint, {
          headers,
          signal: AbortSignal.timeout(2500),
        });
        if (res.ok) {
          const rows = (await res.json()) as Array<Partial<MetaRestaurant>>;
          const trouve = nettoyerLigneRestaurant(rows[0]);
          if (trouve) return trouve;
          return null;
        }
      } catch {
        /* Repli sur le client Supabase ci-dessous */
      }
    }
  }

  try {
    const { data, error } = await supabase
      .from("restaurants")
      .select("nom, description, adresse, logo_url, photo_url, telephone")
      .eq("slug", slugPropre)
      .maybeSingle();
    if (error) return null;
    return nettoyerLigneRestaurant(data as Partial<MetaRestaurant> | null);
  } catch {
    return null;
  }
}

export function construireHeadRestaurant({
  slug,
  chemin,
  meta,
  variante,
}: {
  slug: string;
  chemin: string;
  meta: MetaRestaurant | null | undefined;
  variante: "menu" | "carte" | "boutique";
}) {
  const canonical = urlCanonique(chemin);
  const nom = meta?.nom;
  const prefixeAdresse = meta?.adresse ? `${meta.adresse} — ` : "";
  const image = extraireMetaImage(meta);

  let titre: string;
  let description: string;

  if (variante === "carte") {
    titre = nom
      ? `Carte de ${nom} — Imprimable & PDF | ${SITE_NAME}`
      : `Carte imprimable par catégorie — ${SITE_NAME}`;
    description = nom
      ? `${prefixeAdresse}Carte complète et imprimable (PDF) de ${nom} : entrées, plats, grillades, desserts et boissons avec prix en FDJ.`
      : "Version imprimable (PDF) de la carte du restaurant : entrées, plats, grillades, desserts et boissons avec prix en FDJ, pour les serveurs et les clients sur place.";
  } else if (variante === "boutique") {
    titre = nom
      ? `${nom} — Boutique en ligne (à emporter & livraison) | ${SITE_NAME}`
      : `Boutique en ligne — commande à emporter ou en livraison | ${SITE_NAME}`;
    description = nom
      ? `${prefixeAdresse}${meta?.description ?? `Commandez en ligne chez ${nom}, à emporter ou en livraison. Prix en FDJ.`}`
      : "Consultez la carte du restaurant et commandez en ligne, à emporter ou en livraison. Prix en FDJ.";
  } else {
    titre = nom
      ? `${nom} — Menu QR & commande à table | ${SITE_NAME}`
      : `Menu QR & commande à table — ${SITE_NAME}`;
    description = nom
      ? `${prefixeAdresse}${meta?.description ?? `Consultez la carte de ${nom}, choisissez votre table, commandez et payez en D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay ou espèces. Prix en FDJ.`}`
      : "Consultez la carte du restaurant, choisissez votre table, commandez et payez en D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay ou espèces. Prix en FDJ.";
  }

  const headMeta: MetaTag[] = [
    { title: titre },
    { name: "description", content: description },
    { property: "og:title", content: titre },
    { property: "og:description", content: description },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:type", content: variante === "menu" ? "restaurant.restaurant" : "website" },
    { property: "og:url", content: canonical },
    ...image.tags,
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: titre },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image.url },
  ];

  const scripts =
    nom && variante !== "carte"
      ? [
          {
            type: "application/ld+json",
            children: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Restaurant",
              name: nom,
              url: canonical,
              image: image.url,
              ...(meta?.description ? { description: meta.description } : {}),
              ...(meta?.telephone ? { telephone: meta.telephone } : {}),
              ...(meta?.adresse
                ? {
                    address: {
                      "@type": "PostalAddress",
                      streetAddress: meta.adresse,
                      addressCountry: "DJ",
                    },
                  }
                : {}),
              hasMenu: urlCanonique(`/r/${encodeURIComponent(slug)}`),
            }),
          },
        ]
      : undefined;

  return {
    meta: headMeta,
    links: [{ rel: "canonical", href: canonical }],
    ...(scripts ? { scripts } : {}),
  };
}
