import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowRightLeft,
  Banknote,
  BarChart3,
  CloudOff,
  Landmark,
  Printer,
  Radio,
  Smartphone,
  Split,
  Sun,
  Wallet,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { TicketImpression } from "@/components/TicketImpression";
import { ModalChangerTable } from "@/components/ModalChangerTable";
import { ModalDiviserAddition } from "@/components/ModalDiviserAddition";
import { RapportsFinanciers } from "@/components/admin/RapportsFinanciers";
import { BandeauAppelsServeur } from "@/components/BandeauAppelsServeur";
import { BadgeTypeCommande, BlocContactClient } from "@/components/InfoCommandeDistance";
import { ModalPinEmploye } from "@/components/ModalPinEmploye";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  estCommandeDistance,
  formatFdj,
  LIBELLE_PAIEMENT,
  MODES_PAIEMENT_ORDRE,
  resumeOptionsChoisies,
  type Commande,
  type LigneCommande,
  type ModePaiement,
  libelleTable,
} from "@/lib/menu";
import { useEspace } from "@/lib/use-espace";
import { useWakeLock } from "@/lib/use-wake-lock";
import { validerPaiementMobile } from "@/lib/paiements.functions";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/caisse")({
  head: () => ({
    meta: [
      { title: "Caisse — Dalbo QR" },
      { name: "description", content: "Encaissement des commandes du restaurant." },
      { property: "og:title", content: "Caisse — Dalbo QR" },
      { property: "og:description", content: "Commandes à encaisser en temps réel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Caisse,
});

function iconePourMode(mode: ModePaiement) {
  if (mode === "especes") return Banknote;
  if (mode === "waafi") return Wallet;
  if (mode === "cacpay" || mode === "eab" || mode === "bcipay") return Landmark;
  return Smartphone;
}

function Caisse() {
  const espace = useEspace();
  const { t } = useI18n();
  const restoId = espace?.restaurant?.id;
  const validerMobile = useServerFn(validerPaiementMobile);
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [commandesPayees, setCommandesPayees] = useState<Commande[]>([]);
  const [lignes, setLignes] = useState<Record<string, LigneCommande[]>>({});
  const [payeesJour, setPayeesJour] = useState(0);
  const [ticketCommande, setTicketCommande] = useState<Commande | null>(null);
  const [commandeTableCible, setCommandeTableCible] = useState<Commande | null>(null);
  const [commandeDivisionCible, setCommandeDivisionCible] = useState<Commande | null>(null);
  const [rapportsOuverts, setRapportsOuverts] = useState(false);
  const [enLigne, setEnLigne] = useState(true);
  const [connecte, setConnecte] = useState(false);
  const wakeLock = useWakeLock();

  const chargerLignes = useCallback(async (commandeIds: string[]) => {
    if (commandeIds.length === 0) return;
    const { data } = await supabase
      .from("lignes_commande")
      .select("*")
      .in("commande_id", commandeIds);
    const parCommande: Record<string, LigneCommande[]> = {};
    ((data as LigneCommande[]) ?? []).forEach((l) => {
      (parCommande[l.commande_id] ??= []).push(l);
    });
    setLignes((actuel) => ({ ...actuel, ...parCommande }));
  }, []);

  const charger = useCallback(async () => {
    if (!espace) return;
    let q = supabase
      .from("commandes")
      .select("*")
      .neq("statut", "annulee")
      .order("numero", { ascending: false })
      .limit(200);
    if (restoId) q = q.eq("restaurant_id", restoId);
    const { data, error } = await q;
    if (error) return;
    const liste = (data as Commande[]) ?? [];
    const aPayer = liste.filter((c) => c.statut_paiement !== "paye");
    const debut = new Date();
    debut.setHours(0, 0, 0, 0);
    const payeesAuj = liste.filter(
      (c) => c.statut_paiement === "paye" && new Date(c.created_at) >= debut,
    );
    setCommandes(aPayer);
    setCommandesPayees(payeesAuj);
    const partielAuj = aPayer
      .filter((c) => new Date(c.created_at) >= debut)
      .reduce((s, c) => s + Math.min(c.total_fdj, c.montant_paye_fdj ?? 0), 0);
    setPayeesJour(payeesAuj.reduce((s, c) => s + c.total_fdj, 0) + partielAuj);
    await chargerLignes([...aPayer, ...payeesAuj].map((c) => c.id));
  }, [espace, restoId, chargerLignes]);

  useEffect(() => {
    setEnLigne(navigator.onLine);
    const versEnLigne = () => {
      setEnLigne(true);
      void charger();
    };
    const versHorsLigne = () => {
      setEnLigne(false);
    };
    window.addEventListener("online", versEnLigne);
    window.addEventListener("offline", versHorsLigne);
    return () => {
      window.removeEventListener("online", versEnLigne);
      window.removeEventListener("offline", versHorsLigne);
    };
  }, [charger]);

  useEffect(() => {
    if (!espace) return;
    void charger();
    const ch = supabase
      .channel("caisse")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "commandes",
          ...(restoId ? { filter: `restaurant_id=eq.${restoId}` } : {}),
        },
        () => void charger(),
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "lignes_commande",
          ...(restoId ? { filter: `restaurant_id=eq.${restoId}` } : {}),
        },
        (payload) => {
          const ligne = payload.new as LigneCommande;
          setLignes((actuel) => {
            const existantes = actuel[ligne.commande_id] ?? [];
            if (existantes.some((l) => l.id === ligne.id)) return actuel;
            return { ...actuel, [ligne.commande_id]: [...existantes, ligne] };
          });
        },
      )
      .subscribe((statut) => setConnecte(statut === "SUBSCRIBED"));
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [espace, restoId, charger]);

  const aEncaisser = useMemo(
    () =>
      commandes.reduce(
        (s, c) => s + Math.max(0, c.total_fdj - Math.min(c.total_fdj, c.montant_paye_fdj ?? 0)),
        0,
      ),
    [commandes],
  );

  async function encaisser(c: Commande, mode: ModePaiement) {
    if (!navigator.onLine || !enLigne) {
      toast.error("Connexion perdue — vérifiez le réseau avant d'encaisser.");
      return;
    }
    const verifieAt = new Date().toISOString();
    const dejaPaye = Math.min(c.total_fdj, c.montant_paye_fdj ?? 0);
    const reste = Math.max(0, c.total_fdj - dejaPaye);
    const maj: Commande = {
      ...c,
      statut_paiement: "paye",
      mode_paiement: mode,
      montant_paye_fdj: c.total_fdj,
      paiement_verifie_at: verifieAt,
    };
    setCommandes((l) => l.filter((x) => x.id !== c.id));
    setCommandesPayees((l) => [maj, ...l]);
    try {
      if (dejaPaye > 0 && reste > 0) {
        const { error: errPart } = await supabase.from("paiements_addition").insert({
          commande_id: c.id,
          restaurant_id: c.restaurant_id,
          montant_fdj: reste,
          mode_paiement: mode,
          reference: c.reference_paiement ?? null,
          payeur_label: "Solde",
        });
        if (errPart) throw errPart;
        const { error: errMaj } = await supabase
          .from("commandes")
          .update({
            statut_paiement: "paye",
            mode_paiement: mode,
            montant_paye_fdj: c.total_fdj,
            paiement_verifie_at: verifieAt,
          })
          .eq("id", c.id);
        if (errMaj) throw errMaj;
      } else if (mode === "especes") {
        const { error } = await supabase
          .from("commandes")
          .update({
            statut_paiement: "paye",
            mode_paiement: "especes",
            montant_paye_fdj: c.total_fdj,
            paiement_verifie_at: verifieAt,
          })
          .eq("id", c.id);
        if (error) throw error;
      } else {
        const res = await validerMobile({
          data: {
            commandeId: c.id,
            mode,
            decision: "paye",
            reference: c.reference_paiement,
            telephone: c.telephone_paiement,
          },
        });
        if (res.modeMock) {
          await supabase
            .from("commandes")
            .update({
              statut_paiement: "paye",
              mode_paiement: mode,
              montant_paye_fdj: c.total_fdj,
              paiement_verifie_at: res.paiement_verifie_at,
            })
            .eq("id", c.id);
        } else {
          await supabase.from("commandes").update({ montant_paye_fdj: c.total_fdj }).eq("id", c.id);
        }
      }
      setPayeesJour((v) => v + reste);
      toast.success(`Commande N° ${c.numero} encaissée (${LIBELLE_PAIEMENT[mode]})`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Encaissement impossible, réessayez.");
      setCommandes((l) => [c, ...l]);
      setCommandesPayees((l) => l.filter((x) => x.id !== c.id));
    }
  }

  function gererMajDivision(commandeMaj: Commande) {
    const avant = commandes.find((x) => x.id === commandeMaj.id);
    const deltaPaye = Math.max(
      0,
      (commandeMaj.montant_paye_fdj ?? 0) - (avant?.montant_paye_fdj ?? 0),
    );
    if (deltaPaye > 0) {
      setPayeesJour((v) => v + deltaPaye);
    }
    if (commandeMaj.statut_paiement === "paye") {
      setCommandes((l) => l.filter((x) => x.id !== commandeMaj.id));
      setCommandesPayees((l) =>
        l.some((x) => x.id === commandeMaj.id)
          ? l.map((x) => (x.id === commandeMaj.id ? commandeMaj : x))
          : [commandeMaj, ...l],
      );
      setCommandeDivisionCible(null);
    } else {
      setCommandes((l) => l.map((x) => (x.id === commandeMaj.id ? commandeMaj : x)));
      setCommandeDivisionCible(commandeMaj);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold">{t.caisse.heading}</h1>
          <p className="text-sm text-muted-foreground">{t.caisse.subheading}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ModalPinEmploye
            restaurantId={restoId}
            espaceKey="caisse"
            nomParDefaut={espace?.nom_complet}
          />
          {wakeLock.active ? (
            <span
              title="Écran maintenu allumé"
              aria-label="Écran maintenu allumé"
              className="inline-flex size-7 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400"
            >
              <Sun className="size-3.5" />
            </span>
          ) : null}
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium",
              !enLigne
                ? "bg-destructive/10 text-destructive"
                : connecte
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-muted text-muted-foreground",
            )}
          >
            {enLigne ? <Radio className="size-3.5" /> : <CloudOff className="size-3.5" />}
            {!enLigne ? t.common.offline : connecte ? t.common.liveActive : t.common.connecting}
          </span>
          <Button
            type="button"
            variant="outline"
            className="min-h-[42px] rounded-full px-4 active:scale-[0.98]"
            onClick={() => setRapportsOuverts(true)}
          >
            <BarChart3 className="size-4 text-primary" />
            {t.caisse.reports}
          </Button>
        </div>
      </div>
      {!enLigne ? (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border-2 border-destructive bg-destructive px-4 py-3 text-sm font-bold text-destructive-foreground shadow-sm"
        >
          <CloudOff className="size-5 shrink-0" />
          <span>Connexion perdue — vérifiez le réseau avant d'encaisser</span>
        </div>
      ) : null}
      <BandeauAppelsServeur restaurantId={restoId} channelSuffix="caisse" />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-3xl border bg-card p-5 shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">{t.caisse.toCollect}</p>
          <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
            {formatFdj(aEncaisser)}
          </p>
        </div>
        <div className="rounded-3xl border bg-card p-5 shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">{t.caisse.pendingOrders}</p>
          <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
            {commandes.length}
          </p>
        </div>
        <div className="rounded-3xl border bg-card p-5 shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">{t.caisse.collectedToday}</p>
          <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
            {formatFdj(payeesJour)}
          </p>
        </div>
      </div>

      {commandes.length === 0 ? (
        <p className="rounded-3xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          {t.caisse.allCollected}
        </p>
      ) : (
        <div className="space-y-3">
          {commandes.map((c) => {
            const cmdLignes = lignes[c.id] ?? [];
            const dejaPaye = Math.min(c.total_fdj, c.montant_paye_fdj ?? 0);
            const reste = Math.max(0, c.total_fdj - dejaPaye);
            return (
              <div
                key={c.id}
                className="space-y-3 rounded-3xl border bg-card p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-5"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-lg font-bold">
                        N° {c.numero}
                        {!estCommandeDistance(c) ? ` · ${libelleTable(c)}` : ""}
                      </p>
                      <BadgeTypeCommande commande={c} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(c.created_at).toLocaleTimeString("fr-FR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      · {LIBELLE_PAIEMENT[c.mode_paiement]}
                      {c.reference_paiement ? ` · ${c.reference_paiement}` : ""}
                    </p>
                    <BlocContactClient commande={c} />
                    {dejaPaye > 0 ? (
                      <p className="mt-1 text-xs font-semibold">
                        <span className="text-success">
                          {t.caisse.paidLabel} : {formatFdj(dejaPaye)}
                        </span>
                        {" / "}
                        <span className="text-primary">
                          {t.caisse.remainingLabel} : {formatFdj(reste)}
                        </span>
                      </p>
                    ) : null}
                  </div>
                  {c.statut_paiement === "echoue" ? (
                    <Badge variant="destructive">{t.caisse.paymentRefused}</Badge>
                  ) : dejaPaye > 0 ? (
                    <Badge variant="secondary" className="rounded-full">
                      {t.caisse.partialPayment}
                    </Badge>
                  ) : null}
                  <div className="text-right">
                    <p className="font-display text-xl font-extrabold tabular-nums">
                      {formatFdj(c.total_fdj)}
                    </p>
                    {dejaPaye > 0 ? (
                      <p className="text-xs font-semibold text-primary tabular-nums">
                        {t.caisse.remainingLabel} {formatFdj(reste)}
                      </p>
                    ) : null}
                  </div>
                </div>

                {cmdLignes.length > 0 ? (
                  <ul className="space-y-1 border-t pt-2.5 text-sm">
                    {cmdLignes.map((l) => {
                      const resume = resumeOptionsChoisies(l.options_choisies);
                      return (
                        <li key={l.id} className="flex justify-between gap-3">
                          <div className="min-w-0">
                            <span>
                              <span className="font-semibold text-primary">{l.quantite}×</span>{" "}
                              {l.nom_plat}
                            </span>
                            {resume ? <p className="pl-5 text-xs text-primary">{resume}</p> : null}
                          </div>
                          <span className="shrink-0 tabular-nums text-muted-foreground">
                            {formatFdj(l.prix_unitaire_fdj * l.quantite)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="min-h-[40px] rounded-full active:scale-[0.98]"
                      onClick={() => setTicketCommande(c)}
                    >
                      <Printer className="size-4" /> {t.common.printTicket}
                    </Button>
                    {!estCommandeDistance(c) ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={!enLigne}
                        className="min-h-[40px] rounded-full active:scale-[0.98]"
                        onClick={() => setCommandeTableCible(c)}
                      >
                        <ArrowRightLeft className="size-4" /> {t.caisse.changeTable}
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!enLigne}
                      className="min-h-[40px] rounded-full border-primary/40 text-primary hover:bg-primary/10 active:scale-[0.98]"
                      onClick={() => setCommandeDivisionCible(c)}
                    >
                      <Split className="size-4" /> {t.caisse.splitBill}
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {MODES_PAIEMENT_ORDRE.map((m) => {
                      const Icone = iconePourMode(m);
                      return (
                        <Button
                          key={m}
                          size="sm"
                          disabled={!enLigne}
                          className="min-h-[40px] active:scale-[0.98]"
                          variant={m === c.mode_paiement ? "default" : "outline"}
                          onClick={() => void encaisser(c, m)}
                        >
                          <Icone className="size-4" /> {LIBELLE_PAIEMENT[m]}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {commandesPayees.length > 0 ? (
        <section className="space-y-3 pt-2">
          <h2 className="font-display text-lg font-bold">
            Encaissées aujourd'hui ({commandesPayees.length})
          </h2>
          <div className="space-y-2">
            {commandesPayees.map((c) => {
              const cmdLignes = lignes[c.id] ?? [];
              return (
                <div key={c.id} className="rounded-2xl border bg-card/70 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">
                          N° {c.numero}
                          {!estCommandeDistance(c) ? ` · ${libelleTable(c)}` : ""}
                        </p>
                        <BadgeTypeCommande commande={c} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {new Date(c.created_at).toLocaleTimeString("fr-FR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        · {LIBELLE_PAIEMENT[c.mode_paiement]}
                      </p>
                      <BlocContactClient commande={c} />
                      {cmdLignes.length > 0 ? (
                        <ul className="mt-1.5 space-y-0.5 text-xs text-muted-foreground">
                          {cmdLignes.map((l) => {
                            const resume = resumeOptionsChoisies(l.options_choisies);
                            return (
                              <li key={l.id}>
                                {l.quantite}× {l.nom_plat}
                                {resume ? ` (${resume})` : ""}
                              </li>
                            );
                          })}
                        </ul>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="border-success/50 text-success">
                        Payé
                      </Badge>
                      <span className="font-display text-base font-bold">
                        {formatFdj(c.total_fdj)}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => setTicketCommande(c)}
                      >
                        <Printer className="size-3.5" /> Imprimer ticket
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <TicketImpression
        ouvert={!!ticketCommande}
        onFermer={() => setTicketCommande(null)}
        commande={ticketCommande}
        lignes={ticketCommande ? (lignes[ticketCommande.id] ?? []) : []}
        restaurant={{
          nom: espace?.restaurant?.nom ?? "Restaurant",
          adresse: espace?.restaurant?.adresse ?? null,
          telephone: espace?.restaurant?.telephone ?? null,
        }}
        modeInitial="client"
        modesAutorises={["client", "cuisine"]}
        formatInitial="80mm"
      />

      <ModalChangerTable
        ouvert={!!commandeTableCible}
        commande={commandeTableCible}
        onFermer={() => setCommandeTableCible(null)}
        onConfirme={(commandeId, nouvelleTable) =>
          setCommandes((actuel) =>
            actuel.map((c) => (c.id === commandeId ? { ...c, numero_table: nouvelleTable } : c)),
          )
        }
      />

      <ModalDiviserAddition
        ouvert={!!commandeDivisionCible}
        commande={commandeDivisionCible}
        lignes={commandeDivisionCible ? (lignes[commandeDivisionCible.id] ?? []) : []}
        onFermer={() => setCommandeDivisionCible(null)}
        onCommandeMaj={gererMajDivision}
      />

      <Dialog open={rapportsOuverts} onOpenChange={setRapportsOuverts}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-bold">
              Rapports financiers & Exports
            </DialogTitle>
            <DialogDescription>
              Consultez vos chiffres d'affaires encaissés et exportez vos bilans en Excel ou PDF.
            </DialogDescription>
          </DialogHeader>
          <RapportsFinanciers />
        </DialogContent>
      </Dialog>
    </div>
  );
}
