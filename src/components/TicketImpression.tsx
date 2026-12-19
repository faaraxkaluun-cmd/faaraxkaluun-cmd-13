import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChefHat, FileText, Printer, Receipt } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  formatFdj,
  heureCourte,
  LIBELLE_PAIEMENT,
  libelleTable,
  normaliserOptionsChoisies,
  type Commande,
  type LigneCommande,
} from "@/lib/menu";

export type ModeTicket = "cuisine" | "client";
export type FormatTicket = "58mm" | "80mm" | "pdf";

export type RestaurantTicket = {
  nom: string;
  adresse?: string | null;
  telephone?: string | null;
};

type TicketImpressionProps = {
  ouvert: boolean;
  onFermer: () => void;
  commande: Commande | null;
  lignes: LigneCommande[];
  restaurant: RestaurantTicket;
  modeInitial?: ModeTicket;
  modesAutorises?: ModeTicket[];
  formatInitial?: FormatTicket;
};

const LIBELLE_STATUT_RECU: Record<Commande["statut_paiement"], string> = {
  paye: "Payé",
  en_attente: "En attente",
  echoue: "Paiement refusé",
};

function dateCourteLocale(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function TicketImpression({
  ouvert,
  onFermer,
  commande,
  lignes,
  restaurant,
  modeInitial = "client",
  modesAutorises = ["cuisine", "client"],
  formatInitial = "80mm",
}: TicketImpressionProps) {
  const [mode, setMode] = useState<ModeTicket>(modeInitial);
  const [format, setFormat] = useState<FormatTicket>(formatInitial);
  const [monte, setMonte] = useState(false);

  useEffect(() => {
    setMonte(true);
  }, []);

  useEffect(() => {
    if (ouvert) {
      setMode(modesAutorises.includes(modeInitial) ? modeInitial : (modesAutorises[0] ?? "client"));
      setFormat(formatInitial);
    }
  }, [ouvert, modeInitial, formatInitial, modesAutorises]);

  useEffect(() => {
    if (!ouvert || typeof document === "undefined") return;
    document.body.classList.add("impression-ticket-active");
    return () => {
      document.body.classList.remove("impression-ticket-active");
    };
  }, [ouvert]);

  const pageCss =
    format === "58mm"
      ? "@media print { @page { size: 58mm auto; margin: 2mm; } }"
      : format === "80mm"
        ? "@media print { @page { size: 80mm auto; margin: 3mm; } }"
        : "@media print { @page { size: A4; margin: 12mm; } }";

  return (
    <>
      <Dialog open={ouvert && !!commande} onOpenChange={(v) => !v && onFermer()}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-xl font-bold">
              <Printer className="size-5 text-primary" />
              {mode === "cuisine" ? "Impression Ticket Cuisine" : "Impression Reçu Client"}
            </DialogTitle>
            <DialogDescription>
              Choisissez le format d'impression (58 mm, 80 mm thermique ou PDF) puis lancez
              l'impression.
            </DialogDescription>
          </DialogHeader>

          {modesAutorises.length > 1 ? (
            <div className="grid grid-cols-2 gap-2">
              {modesAutorises.includes("cuisine") ? (
                <button
                  type="button"
                  onClick={() => setMode("cuisine")}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors",
                    mode === "cuisine"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-background hover:bg-secondary",
                  )}
                >
                  <ChefHat className="size-4" />
                  Ticket Cuisine
                </button>
              ) : null}
              {modesAutorises.includes("client") ? (
                <button
                  type="button"
                  onClick={() => setMode("client")}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors",
                    mode === "client"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-background hover:bg-secondary",
                  )}
                >
                  <Receipt className="size-4" />
                  Reçu Client
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Format de papier
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["58mm", "58 mm"],
                  ["80mm", "80 mm"],
                  ["pdf", "PDF / A4"],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setFormat(val)}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors",
                    format === val
                      ? "border-primary bg-primary/10 text-primary"
                      : "bg-card hover:bg-secondary",
                  )}
                >
                  {val === "pdf" ? (
                    <FileText className="size-3.5" />
                  ) : (
                    <Printer className="size-3.5" />
                  )}
                  {label}
                </button>
              ))}
            </div>
            {format === "pdf" ? (
              <p className="text-[11px] text-muted-foreground">
                Dans la boîte d'impression du navigateur, sélectionnez « Enregistrer au format PDF
                ».
              </p>
            ) : null}
          </div>

          {commande ? (
            <div className="flex justify-center overflow-x-auto rounded-2xl border bg-muted/50 p-4">
              <div className="shadow-md">
                <ContenuTicket
                  commande={commande}
                  lignes={lignes}
                  restaurant={restaurant}
                  mode={mode}
                  format={format}
                />
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" className="rounded-full" onClick={onFermer}>
              Fermer
            </Button>
            <Button
              type="button"
              className="rounded-full px-6"
              onClick={() => window.print()}
              disabled={!commande}
            >
              <Printer className="size-4" />
              {format === "pdf" ? "Imprimer / Enregistrer en PDF" : `Imprimer (${format})`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {monte && ouvert && commande
        ? createPortal(
            <div id="zone-impression-ticket" className="hidden print:block">
              <style>{pageCss}</style>
              <div
                className={cn(
                  "mx-auto bg-white text-black",
                  format === "pdf" && "flex justify-center pt-4",
                )}
              >
                <ContenuTicket
                  commande={commande}
                  lignes={lignes}
                  restaurant={restaurant}
                  mode={mode}
                  format={format}
                  pourImpression
                />
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function ContenuTicket({
  commande,
  lignes,
  restaurant,
  mode,
  format,
  pourImpression = false,
}: {
  commande: Commande;
  lignes: LigneCommande[];
  restaurant: RestaurantTicket;
  mode: ModeTicket;
  format: FormatTicket;
  pourImpression?: boolean;
}) {
  const est58 = format === "58mm";
  const estPdf = format === "pdf";

  const largeurClasse = est58
    ? pourImpression
      ? "w-[54mm] max-w-full"
      : "w-[220px]"
    : format === "80mm"
      ? pourImpression
        ? "w-[74mm] max-w-full"
        : "w-[300px]"
      : pourImpression
        ? "w-full max-w-[140mm]"
        : "w-[380px] max-w-full";

  const typoClasse = estPdf
    ? "font-sans text-[13px]"
    : est58
      ? "font-mono text-[11px]"
      : "font-mono text-[12px]";

  const fraisLivraison = commande.frais_livraison_fdj ?? 0;

  if (mode === "cuisine") {
    return (
      <div
        className={cn(
          "bg-white text-black leading-snug",
          largeurClasse,
          typoClasse,
          estPdf ? "rounded-lg border-2 border-black p-6" : "p-3",
        )}
      >
        <div className="border-b-2 border-dashed border-black pb-2 text-center">
          <p className="text-[11px] font-bold uppercase tracking-widest">Ticket Cuisine</p>
          <p className="truncate text-xs font-semibold">{restaurant.nom}</p>
        </div>

        <div className="my-3 text-center">
          <p
            className={cn(
              "font-black leading-none tracking-tight",
              est58 ? "text-3xl" : "text-4xl",
            )}
          >
            #{commande.numero}
          </p>
          <p className={cn("mt-1.5 font-extrabold uppercase", est58 ? "text-sm" : "text-base")}>
            {libelleTable(commande)}
          </p>
          <p className="mt-1 text-[11px] font-semibold">
            {dateCourteLocale(commande.created_at)} à {heureCourte(commande.created_at)}
          </p>
          {commande.nom_client || commande.telephone_client || commande.adresse_livraison ? (
            <div className="mt-2 border-t border-dotted border-black/50 pt-1.5 text-left text-[11px]">
              {commande.nom_client ? (
                <p className="font-bold">Client : {commande.nom_client}</p>
              ) : null}
              {commande.telephone_client ? (
                <p className="font-bold">Tél : {commande.telephone_client}</p>
              ) : null}
              {commande.adresse_livraison ? (
                <p className="break-words font-semibold">Adresse : {commande.adresse_livraison}</p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="border-y-2 border-dashed border-black py-2.5">
          {lignes.length === 0 ? (
            <p className="text-center text-xs">Aucun plat enregistré.</p>
          ) : (
            <ul className="space-y-2">
              {lignes.map((l) => {
                const opts = normaliserOptionsChoisies(l.options_choisies);
                return (
                  <li
                    key={l.id}
                    className="border-b border-dotted border-black/40 pb-1.5 last:border-b-0 last:pb-0"
                  >
                    <div
                      className={cn(
                        "flex items-start gap-2 font-bold",
                        est58 ? "text-xs" : "text-sm",
                      )}
                    >
                      <span className="shrink-0 font-black">{l.quantite}×</span>
                      <span className="flex-1 break-words">{l.nom_plat}</span>
                    </div>
                    {opts.length > 0 ? (
                      <ul className="mt-1 space-y-0.5 pl-5 text-[11px] font-semibold">
                        {opts.map((o, idx) => (
                          <li key={`${l.id}-opt-${idx}`}>
                            ▸ {o.groupe ? `${o.groupe} : ` : ""}
                            {o.nom}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {commande.note ? (
          <div className="mt-3 border-2 border-black p-2">
            <p className="text-[10px] font-black uppercase tracking-wider">Note cuisine :</p>
            <p className="mt-0.5 whitespace-pre-wrap text-xs font-bold">{commande.note}</p>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "bg-white text-black leading-snug",
        largeurClasse,
        typoClasse,
        estPdf ? "rounded-lg border border-black/40 p-6" : "p-3",
      )}
    >
      <div className="border-b border-dashed border-black pb-2.5 text-center">
        <p
          className={cn("font-extrabold uppercase tracking-wide", est58 ? "text-sm" : "text-base")}
        >
          {restaurant.nom}
        </p>
        {restaurant.adresse ? <p className="mt-0.5 text-[11px]">{restaurant.adresse}</p> : null}
        {restaurant.telephone ? <p className="text-[11px]">Tél : {restaurant.telephone}</p> : null}
      </div>

      <div className="border-b border-dashed border-black py-2 text-[11px]">
        <div className="flex justify-between gap-2">
          <span className="font-bold">Reçu N° #{commande.numero}</span>
          <span className="font-bold">{libelleTable(commande)}</span>
        </div>
        <div className="mt-0.5 flex justify-between gap-2">
          <span>Date : {dateCourteLocale(commande.created_at)}</span>
          <span>Heure : {heureCourte(commande.created_at)}</span>
        </div>
        {commande.nom_client ? <p className="mt-0.5">Client : {commande.nom_client}</p> : null}
        {commande.telephone_client ? (
          <p className="mt-0.5 font-semibold">Tél client : {commande.telephone_client}</p>
        ) : null}
        {commande.adresse_livraison ? (
          <p className="mt-0.5 break-words">Adresse : {commande.adresse_livraison}</p>
        ) : null}
      </div>

      <div className="border-b border-dashed border-black py-2.5">
        {lignes.length === 0 ? (
          <p className="text-center text-xs">Détail non disponible.</p>
        ) : (
          <ul className="space-y-2">
            {lignes.map((l) => {
              const opts = normaliserOptionsChoisies(l.options_choisies);
              return (
                <li key={l.id}>
                  <div className="flex items-start justify-between gap-2 font-semibold">
                    <span className="flex-1 break-words">
                      {l.quantite}× {l.nom_plat}
                    </span>
                    <span className="shrink-0 tabular-nums font-bold">
                      {formatFdj(l.prix_unitaire_fdj * l.quantite)}
                    </span>
                  </div>
                  {opts.length > 0 ? (
                    <ul className="mt-0.5 space-y-0.5 pl-4 text-[10px]">
                      {opts.map((o, idx) => (
                        <li key={`${l.id}-copt-${idx}`} className="flex justify-between gap-2">
                          <span>+ {o.nom}</span>
                          {o.prix_supplement_fdj > 0 ? (
                            <span className="tabular-nums">
                              +{formatFdj(o.prix_supplement_fdj)}
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {l.quantite > 1 ? (
                    <p className="pl-4 text-[10px] opacity-80">
                      ({formatFdj(l.prix_unitaire_fdj)} / unité)
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="border-b border-dashed border-black py-2">
        {(commande.remise_fdj ?? 0) > 0 ? (
          <div className="mb-1 flex justify-between text-xs">
            <span>Sous-total</span>
            <span className="tabular-nums">
              {formatFdj(commande.total_fdj + (commande.remise_fdj ?? 0) - fraisLivraison)}
            </span>
          </div>
        ) : null}
        {fraisLivraison > 0 ? (
          <div className="mb-1 flex justify-between text-xs">
            <span>Frais de livraison</span>
            <span className="tabular-nums">{formatFdj(fraisLivraison)}</span>
          </div>
        ) : null}
        {(commande.remise_fdj ?? 0) > 0 ? (
          <div className="mb-1 flex justify-between text-xs font-semibold">
            <span>
              Remise
              {commande.code_promo_utilise ? ` (${commande.code_promo_utilise})` : ""}
              {commande.fidelite_utilisee ? " (Fidélité)" : ""}
            </span>
            <span className="tabular-nums">-{formatFdj(commande.remise_fdj ?? 0)}</span>
          </div>
        ) : null}
        <div className={cn("flex justify-between font-black", est58 ? "text-sm" : "text-base")}>
          <span>TOTAL</span>
          <span className="tabular-nums">{formatFdj(commande.total_fdj)}</span>
        </div>
        {(commande.montant_paye_fdj ?? 0) > 0 && commande.statut_paiement !== "paye" ? (
          <div className="mt-1 space-y-0.5 text-[11px]">
            <div className="flex justify-between">
              <span>Déjà payé</span>
              <span className="tabular-nums font-semibold">
                {formatFdj(Math.min(commande.total_fdj, commande.montant_paye_fdj ?? 0))}
              </span>
            </div>
            <div className="flex justify-between font-bold">
              <span>Reste à payer</span>
              <span className="tabular-nums">
                {formatFdj(Math.max(0, commande.total_fdj - (commande.montant_paye_fdj ?? 0)))}
              </span>
            </div>
          </div>
        ) : null}
      </div>

      <div className="border-b border-dashed border-black py-2 text-[11px]">
        <div className="flex justify-between gap-2">
          <span>Mode de paiement</span>
          <span className="font-bold">{LIBELLE_PAIEMENT[commande.mode_paiement]}</span>
        </div>
        <div className="mt-0.5 flex justify-between gap-2">
          <span>Statut</span>
          <span className="font-bold uppercase">
            {LIBELLE_STATUT_RECU[commande.statut_paiement]}
          </span>
        </div>
        {commande.reference_paiement ? (
          <div className="mt-0.5 flex justify-between gap-2">
            <span>Réf. transaction</span>
            <span className="font-bold">{commande.reference_paiement}</span>
          </div>
        ) : null}
      </div>

      <p className="pt-2.5 text-center text-[11px] font-semibold">
        Merci pour votre commande chez {restaurant.nom} ! À bientôt.
      </p>
    </div>
  );
}
