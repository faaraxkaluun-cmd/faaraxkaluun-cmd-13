import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Banknote,
  CheckCircle2,
  Landmark,
  ListChecks,
  Minus,
  PencilLine,
  Plus,
  Smartphone,
  Split,
  Users,
  Wallet,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  formatFdj,
  heureCourte,
  LIBELLE_PAIEMENT,
  libelleTable,
  MODES_PAIEMENT_ORDRE,
  type Commande,
  type LigneCommande,
  type ModePaiement,
  type PaiementAddition,
} from "@/lib/menu";

type ModeDivision = "egales" | "plats" | "libre";

type ModalDiviserAdditionProps = {
  commande: Commande | null;
  lignes: LigneCommande[];
  ouvert: boolean;
  onFermer: () => void;
  onCommandeMaj: (commandeMaj: Commande) => void;
};

function iconeMode(mode: ModePaiement) {
  if (mode === "especes") return Banknote;
  if (mode === "waafi") return Wallet;
  if (mode === "cacpay" || mode === "eab" || mode === "bcipay") return Landmark;
  return Smartphone;
}

export function ModalDiviserAddition({
  commande,
  lignes,
  ouvert,
  onFermer,
  onCommandeMaj,
}: ModalDiviserAdditionProps) {
  const [paiements, setPaiements] = useState<PaiementAddition[]>([]);
  const [chargement, setChargement] = useState(false);
  const [modeDivision, setModeDivision] = useState<ModeDivision>("egales");
  const [nbPersonnes, setNbPersonnes] = useState<number>(2);
  const [selectionPlats, setSelectionPlats] = useState<Record<string, number>>({});
  const [montantLibre, setMontantLibre] = useState<string>("");
  const [modePaiement, setModePaiement] = useState<ModePaiement>("especes");
  const [payeurLabel, setPayeurLabel] = useState("");
  const [reference, setReference] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const chargerPaiements = useCallback(async (commandeId: string) => {
    setChargement(true);
    const { data } = await supabase
      .from("paiements_addition")
      .select("*")
      .eq("commande_id", commandeId)
      .order("created_at", { ascending: true });
    setPaiements((data as PaiementAddition[]) ?? []);
    setChargement(false);
  }, []);

  useEffect(() => {
    if (ouvert && commande) {
      setModeDivision("egales");
      setNbPersonnes(2);
      setSelectionPlats({});
      setMontantLibre("");
      setModePaiement(commande.mode_paiement);
      setPayeurLabel("");
      setReference("");
      void chargerPaiements(commande.id);
    } else {
      setPaiements([]);
    }
  }, [ouvert, commande, chargerPaiements]);

  const sommePaiements = useMemo(
    () => paiements.reduce((s, p) => s + Math.max(0, p.montant_fdj), 0),
    [paiements],
  );

  const dejaPaye = useMemo(() => {
    if (!commande) return 0;
    return Math.min(commande.total_fdj, Math.max(commande.montant_paye_fdj ?? 0, sommePaiements));
  }, [commande, sommePaiements]);

  const reste = useMemo(() => {
    if (!commande) return 0;
    return Math.max(0, commande.total_fdj - dejaPaye);
  }, [commande, dejaPaye]);

  const montantPartEgale = useMemo(() => {
    if (!commande || reste <= 0) return 0;
    const n = Math.max(2, Math.round(nbPersonnes || 2));
    const partStandard = Math.round(commande.total_fdj / n);
    if (paiements.length + 1 >= n || reste <= partStandard) {
      return reste;
    }
    return Math.min(reste, Math.max(1, partStandard));
  }, [commande, reste, nbPersonnes, paiements.length]);

  const montantPlatsBrut = useMemo(
    () =>
      lignes.reduce((s, l) => {
        const q = selectionPlats[l.id] ?? 0;
        return s + q * l.prix_unitaire_fdj;
      }, 0),
    [lignes, selectionPlats],
  );

  const montantPlats = useMemo(
    () => Math.min(reste, Math.max(0, Math.round(montantPlatsBrut))),
    [reste, montantPlatsBrut],
  );

  const montantLibreNum = useMemo(
    () => Math.min(reste, Math.max(0, Math.round(Number(montantLibre) || 0))),
    [reste, montantLibre],
  );

  const montantAEncaisser =
    modeDivision === "egales"
      ? montantPartEgale
      : modeDivision === "plats"
        ? montantPlats
        : montantLibreNum;

  const pourcentagePaye =
    commande && commande.total_fdj > 0
      ? Math.min(100, Math.round((dejaPaye / commande.total_fdj) * 100))
      : 0;

  function ajusterPlat(ligneId: string, maxQte: number, delta: number) {
    setSelectionPlats((prev) => {
      const actuel = prev[ligneId] ?? 0;
      const suivant = Math.max(0, Math.min(maxQte, actuel + delta));
      if (suivant === 0) {
        const { [ligneId]: _drop, ...rest } = prev;
        return rest;
      }
      return { ...prev, [ligneId]: suivant };
    });
  }

  async function encaisserPart(e: React.FormEvent) {
    e.preventDefault();
    if (!commande || montantAEncaisser <= 0 || envoi) return;
    setEnvoi(true);
    try {
      const labelNet =
        payeurLabel.trim() ||
        (modeDivision === "egales" ? `Part ${paiements.length + 1}/${nbPersonnes}` : null);
      const refNet = reference.trim() ? reference.trim().toUpperCase() : null;

      const { data: insere, error: errInsert } = await supabase
        .from("paiements_addition")
        .insert({
          commande_id: commande.id,
          restaurant_id: commande.restaurant_id,
          montant_fdj: montantAEncaisser,
          mode_paiement: modePaiement,
          reference: refNet,
          payeur_label: labelNet,
        })
        .select()
        .single();

      if (errInsert) throw errInsert;

      const nouveauPaye = Math.min(commande.total_fdj, dejaPaye + montantAEncaisser);
      const entierementPayee = nouveauPaye >= commande.total_fdj;
      const maintenant = new Date().toISOString();

      const champsMaj: Partial<Commande> = entierementPayee
        ? {
            montant_paye_fdj: commande.total_fdj,
            statut_paiement: "paye",
            mode_paiement: modePaiement,
            paiement_verifie_at: maintenant,
          }
        : {
            montant_paye_fdj: nouveauPaye,
          };

      const { error: errMaj } = await supabase
        .from("commandes")
        .update(champsMaj)
        .eq("id", commande.id);

      if (errMaj) throw errMaj;

      const commandeMaj: Commande = { ...commande, ...champsMaj };
      onCommandeMaj(commandeMaj);

      if (insere) {
        setPaiements((prev) => [...prev, insere as PaiementAddition]);
      } else {
        await chargerPaiements(commande.id);
      }

      setSelectionPlats({});
      setMontantLibre("");
      setPayeurLabel("");
      setReference("");

      if (entierementPayee) {
        toast.success(`Commande #${commande.numero} entièrement soldée !`);
        onFermer();
      } else {
        toast.success(
          `Part de ${formatFdj(montantAEncaisser)} encaissée (${LIBELLE_PAIEMENT[modePaiement]}). Reste ${formatFdj(commande.total_fdj - nouveauPaye)}.`,
        );
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Impossible d'enregistrer ce paiement partiel.",
      );
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Dialog open={ouvert && !!commande} onOpenChange={(v) => !v && onFermer()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-xl font-bold">
            <Split className="size-5 text-primary" />
            Diviser l'addition — N° {commande?.numero}
          </DialogTitle>
          <DialogDescription>
            {commande ? `${libelleTable(commande)} · Total : ${formatFdj(commande.total_fdj)}` : ""}
          </DialogDescription>
        </DialogHeader>

        {commande ? (
          <div className="space-y-4">
            <div className="rounded-2xl border bg-secondary/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
                <span className="text-success">Payé : {formatFdj(dejaPaye)}</span>
                <span className="text-primary">Reste : {formatFdj(reste)}</span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-background">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${pourcentagePaye}%` }}
                />
              </div>

              {chargement ? (
                <p className="mt-2 text-xs text-muted-foreground">Chargement des paiements…</p>
              ) : paiements.length > 0 ? (
                <ul className="mt-3 space-y-1 border-t pt-2 text-xs">
                  {paiements.map((p, idx) => (
                    <li key={p.id} className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        <CheckCircle2 className="mr-1 inline size-3.5 text-success" />
                        {p.payeur_label || `Part ${idx + 1}`} · {LIBELLE_PAIEMENT[p.mode_paiement]}
                        {p.reference ? ` (${p.reference})` : ""} · {heureCourte(p.created_at)}
                      </span>
                      <span className="font-semibold tabular-nums">{formatFdj(p.montant_fdj)}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            {reste > 0 ? (
              <form onSubmit={(e) => void encaisserPart(e)} className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["egales", "Parts égales", Users],
                      ["plats", "Par plats", ListChecks],
                      ["libre", "Montant libre", PencilLine],
                    ] as const
                  ).map(([val, label, Icone]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setModeDivision(val)}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors",
                        modeDivision === val
                          ? "border-primary bg-primary text-primary-foreground"
                          : "bg-card hover:bg-secondary",
                      )}
                    >
                      <Icone className="size-3.5" />
                      {label}
                    </button>
                  ))}
                </div>

                {modeDivision === "egales" ? (
                  <div className="space-y-3 rounded-2xl border bg-card p-3.5">
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                      Nombre de personnes
                    </Label>
                    <div className="flex flex-wrap items-center gap-2">
                      {[2, 3, 4, 5, 6].map((n) => (
                        <Button
                          key={n}
                          type="button"
                          size="sm"
                          variant={nbPersonnes === n ? "default" : "outline"}
                          className="rounded-full"
                          onClick={() => setNbPersonnes(n)}
                        >
                          {n} pers.
                        </Button>
                      ))}
                      <Input
                        type="number"
                        min={2}
                        max={30}
                        value={nbPersonnes}
                        onChange={(e) => setNbPersonnes(Math.max(2, Number(e.target.value) || 2))}
                        className="h-8 w-20 text-center"
                        aria-label="Nombre personnalisé de personnes"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Part calculée :{" "}
                      <strong className="text-foreground">{formatFdj(montantPartEgale)}</strong>
                      {paiements.length > 0 && montantPartEgale === reste ? " (solde restant)" : ""}
                    </p>
                  </div>
                ) : modeDivision === "plats" ? (
                  <div className="space-y-2 rounded-2xl border bg-card p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                        Sélectionnez les plats de cette part
                      </Label>
                      {Object.keys(selectionPlats).length > 0 ? (
                        <button
                          type="button"
                          className="text-xs font-medium text-primary underline"
                          onClick={() => setSelectionPlats({})}
                        >
                          Réinitialiser
                        </button>
                      ) : null}
                    </div>
                    {lignes.length === 0 ? (
                      <p className="py-3 text-xs text-muted-foreground">
                        Aucun détail de plat disponible sur cette commande. Utilisez « Montant libre
                        ».
                      </p>
                    ) : (
                      <ul className="divide-y">
                        {lignes.map((l) => {
                          const choisie = selectionPlats[l.id] ?? 0;
                          return (
                            <li key={l.id} className="flex items-center justify-between gap-3 py-2">
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">
                                  {l.quantite}× {l.nom_plat}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {formatFdj(l.prix_unitaire_fdj)} / unité
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="outline"
                                  className="size-7 rounded-full"
                                  disabled={choisie <= 0}
                                  onClick={() => ajusterPlat(l.id, l.quantite, -1)}
                                >
                                  <Minus className="size-3.5" />
                                </Button>
                                <span className="w-5 text-center text-xs font-bold tabular-nums">
                                  {choisie}
                                </span>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="outline"
                                  className="size-7 rounded-full"
                                  disabled={choisie >= l.quantite}
                                  onClick={() => ajusterPlat(l.id, l.quantite, 1)}
                                >
                                  <Plus className="size-3.5" />
                                </Button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    {montantPlatsBrut > reste ? (
                      <p className="text-xs text-amber-600 dark:text-amber-400">
                        Montant ajusté au reste dû ({formatFdj(reste)}).
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <div className="space-y-3 rounded-2xl border bg-card p-3.5">
                    <Label htmlFor="montant-libre-part">Montant à encaisser (FDJ)</Label>
                    <Input
                      id="montant-libre-part"
                      type="number"
                      min={1}
                      max={reste}
                      value={montantLibre}
                      onChange={(e) => setMontantLibre(e.target.value)}
                      placeholder={`Ex. ${Math.round(reste / 2)}`}
                    />
                    <div className="flex flex-wrap gap-2">
                      {[
                        ["25 %", Math.max(1, Math.round(reste * 0.25))],
                        ["50 %", Math.max(1, Math.round(reste * 0.5))],
                        ["Tout le reste", reste],
                      ].map(([lbl, val]) => (
                        <Button
                          key={String(lbl)}
                          type="button"
                          size="sm"
                          variant="outline"
                          className="rounded-full text-xs"
                          onClick={() => setMontantLibre(String(val))}
                        >
                          {lbl} ({formatFdj(Number(val))})
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-3 rounded-2xl border bg-card p-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="payeur-label" className="text-xs">
                        Libellé (optionnel)
                      </Label>
                      <Input
                        id="payeur-label"
                        value={payeurLabel}
                        onChange={(e) => setPayeurLabel(e.target.value)}
                        placeholder={`Ex. Client ${paiements.length + 1}`}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="ref-part" className="text-xs">
                        Référence mobile / bancaire (optionnel)
                      </Label>
                      <Input
                        id="ref-part"
                        value={reference}
                        onChange={(e) => setReference(e.target.value)}
                        placeholder="Ex. DM9X2A"
                        className="uppercase"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Mode de paiement de cette part</Label>
                    <div className="flex flex-wrap gap-2">
                      {MODES_PAIEMENT_ORDRE.map((m) => {
                        const Icone = iconeMode(m);
                        return (
                          <Button
                            key={m}
                            type="button"
                            size="sm"
                            variant={modePaiement === m ? "default" : "outline"}
                            className="rounded-xl"
                            onClick={() => setModePaiement(m)}
                          >
                            <Icone className="size-3.5" />
                            {LIBELLE_PAIEMENT[m]}
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <Badge variant="secondary" className="rounded-full px-3 py-1.5 text-sm font-bold">
                    Part : {formatFdj(montantAEncaisser)}
                  </Badge>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-full"
                      onClick={onFermer}
                    >
                      Fermer
                    </Button>
                    <Button
                      type="submit"
                      className="rounded-full px-5"
                      disabled={montantAEncaisser <= 0 || envoi}
                    >
                      {envoi ? "Encaissement…" : `Encaisser · ${formatFdj(montantAEncaisser)}`}
                    </Button>
                  </div>
                </div>
              </form>
            ) : (
              <div className="rounded-2xl border border-success/40 bg-success/10 p-4 text-center">
                <p className="font-semibold text-success">Addition entièrement réglée !</p>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-3 rounded-full"
                  onClick={onFermer}
                >
                  Fermer
                </Button>
              </div>
            )}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
