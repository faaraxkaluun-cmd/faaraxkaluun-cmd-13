import { useState } from "react";
import { Expand, UtensilsCrossed } from "lucide-react";

import { cn } from "@/lib/utils";
import dishSambousa from "@/assets/images/dish_sambousa_1797461105661.jpg";
import dishSkoudehkaris from "@/assets/images/dish_skoudehkaris_1797461103758.jpg";
import dishPoissonYemeni from "@/assets/images/dish_poisson_yemeni_1797461107107.jpg";
import dishBrochettesBoeuf from "@/assets/images/dish_brochettes_boeuf_1797461105168.jpg";
import dishLangousteGrillee from "@/assets/images/dish_langouste_grillee_1797461106808.jpg";
import dishJusMangue from "@/assets/images/dish_jus_mangue_1797461104661.jpg";

const DEMO_ASSET_MAP: Record<string, string> = {
  "/src/assets/images/dish_sambousa_1797461105661.jpg": dishSambousa,
  "/src/assets/images/dish_skoudehkaris_1797461103758.jpg": dishSkoudehkaris,
  "/src/assets/images/dish_poisson_yemeni_1797461107107.jpg": dishPoissonYemeni,
  "/src/assets/images/dish_brochettes_boeuf_1797461105168.jpg": dishBrochettesBoeuf,
  "/src/assets/images/dish_langouste_grillee_1797461106808.jpg": dishLangousteGrillee,
  "/src/assets/images/dish_jus_mangue_1797461104661.jpg": dishJusMangue,
};

export function resoudreImagePlat(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  return DEMO_ASSET_MAP[trimmed] ?? trimmed;
}

type PhotoPlatFlottanteProps = {
  src: string | null | undefined;
  alt: string;
  onClick?: () => void;
  className?: string;
  compact?: boolean;
};

/**
 * Photo de plat flottante avec ombre portée douce, lévitation fluide et repli visuel soigné.
 */
export function PhotoPlatFlottante({
  src,
  alt,
  onClick,
  className,
  compact = false,
}: PhotoPlatFlottanteProps) {
  const [erreurChargement, setErreurChargement] = useState(false);
  const [charge, setCharge] = useState(false);
  const urlResolue = resoudreImagePlat(src);
  const afficherPhoto = Boolean(urlResolue) && !erreurChargement;

  const contenu = (
    <div className={cn("relative", compact ? "pt-1" : "-mt-6 px-3", className)}>
      {/* Ombre au sol douce pour accentuer l'effet flottant */}
      <div
        aria-hidden="true"
        className="pointer-events-none mx-auto h-3 w-[82%] translate-y-2 rounded-full bg-foreground/15 blur-md transition-transform duration-300 group-hover:scale-95 group-hover:opacity-80"
      />
      <div
        className={cn(
          "animate-float-plat relative -mt-3 aspect-[4/3] w-full overflow-hidden rounded-2xl bg-secondary ring-4 ring-card",
          "shadow-[0_18px_34px_-10px_oklch(0.32_0.08_38/0.35),0_6px_14px_-4px_oklch(0.24_0.04_45/0.16)]",
          "transition-transform duration-300 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.02]",
        )}
      >
        {afficherPhoto && urlResolue ? (
          <>
            {!charge ? (
              <div
                aria-hidden="true"
                className="absolute inset-0 animate-pulse bg-gradient-to-br from-secondary via-muted to-secondary"
              />
            ) : null}
            <img
              src={urlResolue}
              alt={alt}
              loading="lazy"
              referrerPolicy="no-referrer"
              onLoad={() => setCharge(true)}
              onError={() => setErreurChargement(true)}
              className={cn(
                "size-full object-cover transition-all duration-500 ease-out group-hover:scale-105",
                charge ? "opacity-100" : "opacity-0",
              )}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-white/10"
            />
            {onClick ? (
              <span className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex size-8 items-center justify-center rounded-full bg-black/50 text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100">
                <Expand className="size-3.5" />
              </span>
            ) : null}
          </>
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-secondary via-muted to-accent/25 px-3 text-center">
            <UtensilsCrossed className="size-7 text-primary/65" />
            <span className="line-clamp-1 text-xs font-medium text-muted-foreground">{alt}</span>
          </div>
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Agrandir la photo de ${alt}`}
        className="block w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-2xl"
      >
        {contenu}
      </button>
    );
  }

  return contenu;
}
