import { Bike, MapPin, MessageCircle, Phone, ShoppingBag, User } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { estCommandeDistance, lienWhatsAppClient, type Commande } from "@/lib/menu";

/**
 * Badge bien visible pour les commandes à distance (« LIVRAISON » ou « RETRAIT / À EMPORTER »).
 * Retourne null pour une commande sur place afin de préserver l'affichage habituel « Table X ».
 */
export function BadgeTypeCommande({
  commande,
  className,
}: {
  commande: Pick<Commande, "numero_table" | "type_commande">;
  className?: string;
}) {
  if (!estCommandeDistance(commande)) return null;
  const estLivraison = commande.type_commande === "livraison";

  return (
    <Badge
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide shadow-xs",
        estLivraison
          ? "bg-amber-600 text-white hover:bg-amber-600"
          : "bg-sky-600 text-white hover:bg-sky-600",
        className,
      )}
    >
      {estLivraison ? <Bike className="size-3.5" /> : <ShoppingBag className="size-3.5" />}
      {estLivraison ? "LIVRAISON" : "RETRAIT / À EMPORTER"}
    </Badge>
  );
}

/**
 * Bloc coordonnées client pour les commandes à distance (nom, téléphone cliquable tel:,
 * lien WhatsApp wa.me et adresse de livraison). En mode compact (cuisine), affiche le nom.
 */
export function BlocContactClient({
  commande,
  compact = false,
  className,
}: {
  commande: Pick<
    Commande,
    | "numero"
    | "numero_table"
    | "type_commande"
    | "nom_client"
    | "telephone_client"
    | "adresse_livraison"
  >;
  compact?: boolean;
  className?: string;
}) {
  const estDistance = estCommandeDistance(commande);
  const nom = commande.nom_client?.trim() || null;
  const tel = commande.telephone_client?.trim() || null;
  const adresse =
    commande.type_commande === "livraison" || commande.adresse_livraison?.trim()
      ? commande.adresse_livraison?.trim() || null
      : null;

  if (!estDistance && !nom && !adresse) return null;
  if (!nom && !tel && !adresse) return null;

  if (compact) {
    if (!nom) return null;
    return (
      <p
        className={cn(
          "mt-1 inline-flex items-center gap-1 text-xs font-semibold text-foreground",
          className,
        )}
      >
        <User className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="truncate">{nom}</span>
      </p>
    );
  }

  const telHref = tel ? `tel:${tel.replace(/\s+/g, "")}` : null;
  const waHref = lienWhatsAppClient(
    tel,
    `Bonjour, concernant votre commande #${commande.numero} :`,
  );

  return (
    <div
      className={cn(
        "mt-2 space-y-1 rounded-xl border bg-muted/40 px-3 py-2 text-xs text-foreground",
        className,
      )}
    >
      {nom ? (
        <p className="flex items-center gap-1.5 font-semibold">
          <User className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{nom}</span>
        </p>
      ) : null}
      {tel && telHref ? (
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={telHref}
            className="inline-flex items-center gap-1 font-semibold text-primary underline underline-offset-2 hover:opacity-80"
          >
            <Phone className="size-3.5 shrink-0" />
            <span dir="ltr">{tel}</span>
          </a>
          {waHref ? (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-emerald-600/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-600/25 dark:text-emerald-400"
            >
              <MessageCircle className="size-3 shrink-0" />
              WhatsApp
            </a>
          ) : null}
        </div>
      ) : null}
      {adresse ? (
        <p className="flex items-start gap-1.5 text-muted-foreground">
          <MapPin className="mt-0.5 size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span className="break-words text-foreground">{adresse}</span>
        </p>
      ) : null}
    </div>
  );
}
