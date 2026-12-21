import { Minus, Plus, UtensilsCrossed } from "lucide-react";
import { useState } from "react";

import { resoudreImagePlat } from "@/components/PhotoPlatFlottante";
import { Button } from "@/components/ui/button";
import { formatFdj, type Plat } from "@/lib/menu";
import { cn } from "@/lib/utils";

type CartePlatMenuProps = {
  plat: Plat;
  ferme: boolean;
  quantite: number;
  hasOptions?: boolean;
  stockAtteint?: boolean;
  onApercu: (plat: Plat) => void;
  onAjouter: (plat: Plat) => void;
  onDecrementer?: ((plat: Plat) => void) | undefined;
  labels: {
    inStock: string;
    lowStock: string;
    soldOut: string;
    optionsAvailable: string;
    add: string;
  };
};

/**
 * Carte visuelle plein cadre pour les grilles 2 colonnes mobile / 3 colonnes tablette+desktop
 * des menus clients (/r/$slug et /restaurant/$slug).
 */
export function CartePlatMenu({
  plat,
  ferme,
  quantite,
  hasOptions = false,
  stockAtteint = false,
  onApercu,
  onAjouter,
  onDecrementer,
  labels,
}: CartePlatMenuProps) {
  const [erreurImg, setErreurImg] = useState(false);
  const imgUrl = resoudreImagePlat(plat.image_url);
  const afficherPhoto = Boolean(imgUrl) && !erreurImg;

  const stock = plat.stock_portions ?? null;
  const epuise = !plat.disponible || stock === 0;
  const stockFaible = !epuise && stock !== null && stock > 0 && stock <= 5;

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md",
        epuise && "opacity-75",
      )}
    >
      <button
        type="button"
        onClick={() => onApercu(plat)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-secondary text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        aria-label={plat.nom}
      >
        {afficherPhoto ? (
          <img
            src={imgUrl ?? ""}
            alt={plat.nom}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setErreurImg(true)}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center bg-gradient-to-br from-secondary via-muted to-secondary/70 text-muted-foreground/60">
            <UtensilsCrossed className="size-8 sm:size-10" strokeWidth={1.6} aria-hidden="true" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-2">
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold leading-tight tracking-tight shadow-sm backdrop-blur-sm sm:text-[11px]",
              epuise
                ? "bg-destructive/90 text-destructive-foreground"
                : stockFaible
                  ? "bg-amber-500/95 text-white"
                  : "bg-emerald-600/90 text-white",
            )}
          >
            {epuise
              ? labels.soldOut
              : stockFaible
                ? `${labels.lowStock} · ${stock}`
                : labels.inStock}
          </span>

          {quantite > 0 ? (
            <span className="inline-flex min-w-[22px] items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums text-primary-foreground shadow-sm">
              {quantite}
            </span>
          ) : null}
        </div>
      </button>

      <div className="flex flex-1 flex-col p-2.5 sm:p-3.5">
        <button
          type="button"
          onClick={() => onApercu(plat)}
          className="text-start focus-visible:outline-none"
        >
          <h3 className="line-clamp-2 text-[13px] font-bold leading-snug text-foreground sm:text-[15px]">
            {plat.nom}
          </h3>
        </button>

        {plat.description ? (
          <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground sm:text-xs">
            {plat.description}
          </p>
        ) : null}

        {hasOptions && !epuise ? (
          <p className="mt-1 text-[10px] font-semibold text-primary sm:text-[11px]">
            {labels.optionsAvailable}
          </p>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-1.5 pt-3">
          <span className="font-display text-[13px] font-extrabold tabular-nums text-primary sm:text-base">
            {formatFdj(plat.prix_fdj)}
          </span>

          {epuise ? (
            <span className="inline-flex h-10 items-center rounded-full bg-muted px-2.5 text-[11px] font-semibold text-muted-foreground">
              {labels.soldOut}
            </span>
          ) : quantite > 0 && !hasOptions && onDecrementer ? (
            <div className="flex items-center gap-0.5 rounded-full border border-primary/25 bg-primary/10 p-0.5">
              <button
                type="button"
                onClick={() => onDecrementer(plat)}
                aria-label={`− ${plat.nom}`}
                className="inline-flex size-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-card active:scale-95"
              >
                <Minus className="size-4" aria-hidden="true" />
              </button>
              <span className="min-w-[18px] text-center text-xs font-extrabold tabular-nums text-foreground">
                {quantite}
              </span>
              <button
                type="button"
                disabled={ferme || stockAtteint}
                onClick={() => onAjouter(plat)}
                aria-label={`+ ${plat.nom}`}
                className="inline-flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition-transform active:scale-95 disabled:opacity-40"
              >
                <Plus className="size-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <Button
              type="button"
              size="icon"
              disabled={ferme || stockAtteint}
              onClick={() => onAjouter(plat)}
              aria-label={`${labels.add} ${plat.nom}`}
              className="size-10 shrink-0 rounded-full shadow-sm transition-all duration-200 active:scale-95"
            >
              <Plus className="size-5" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
