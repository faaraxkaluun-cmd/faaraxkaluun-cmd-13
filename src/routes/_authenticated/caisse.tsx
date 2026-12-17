import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Banknote, Printer, Smartphone, Wallet } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { TicketImpression } from "@/components/TicketImpression";
import { BandeauAppelsServeur } from "@/components/BandeauAppelsServeur";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  formatFdj,
  LIBELLE_PAIEMENT,
  resumeOptionsChoisies,
  type Commande,
  type LigneCommande,
  type ModePaiement,
  libelleTable,
} from "@/lib/menu";
import { useEspace } from "@/lib/use-espace";
import { validerPaiementMobile } from "@/lib/paiements.functions";

export const Route = createFileRoute("/_authenticated/caisse")({
  head: () => ({
    meta: [
      { title: "Caisse — Speedy Menu Pro" },
      { name: "description", content: "Encaissement des commandes du restaurant." },
      { property: "og:title", content: "Caisse — Speedy Menu Pro" },
      { property: "og:description", content: "Commandes à encaisser en temps réel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Caisse,
});

const MODES: { v: ModePaiement; icone: typeof Banknote }[] = [
  { v: "especes", icone: Banknote },
  { v: "dmoney", icone: Smartphone },
  { v: "waafi", icone: Wallet },
];

function Caisse() {
  const espace = useEspace();
  const restoId = espace?.restaurant?.id;
  const validerMobile = useServerFn(validerPaiementMobile);
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [commandesPayees, setCommandesPayees] = useState<Commande[]>([]);
  const [lignes, setLignes] = useState<Record<string, LigneCommande[]>>({});
  const [payeesJour, setPayeesJour] = useState(0);
  const [ticketCommande, setTicketCommande] = useState<Commande | null>(null);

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

  useEffect(() => {
    if (!espace) return;
    const charger = async () => {
      let q = supabase
        .from("commandes")
        .select("*")
        .neq("statut", "annulee")
        .order("numero", { ascending: false })
        .limit(200);
      if (restoId) q = q.eq("restaurant_id", restoId);
      const { data } = await q;
      const liste = (data as Commande[]) ?? [];
      const aPayer = liste.filter((c) => c.statut_paiement !== "paye");
      const debut = new Date();
      debut.setHours(0, 0, 0, 0);
      const payeesAuj = liste.filter(
        (c) => c.statut_paiement === "paye" && new Date(c.created_at) >= debut,
      );
      setCommandes(aPayer);
      setCommandesPayees(payeesAuj);
      setPayeesJour(payeesAuj.reduce((s, c) => s + c.total_fdj, 0));
      await chargerLignes([...aPayer, ...payeesAuj].map((c) => c.id));
    };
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
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [espace, restoId, chargerLignes]);

  const aEncaisser = useMemo(() => commandes.reduce((s, c) => s + c.total_fdj, 0), [commandes]);

  async function encaisser(c: Commande, mode: ModePaiement) {
    const verifieAt = new Date().toISOString();
    const maj: Commande = {
      ...c,
      statut_paiement: "paye",
      mode_paiement: mode,
      paiement_verifie_at: verifieAt,
    };
    setCommandes((l) => l.filter((x) => x.id !== c.id));
    setCommandesPayees((l) => [maj, ...l]);
    try {
      if (mode === "especes") {
        const { error } = await supabase
          .from("commandes")
          .update({
            statut_paiement: "paye",
            mode_paiement: "especes",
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
              paiement_verifie_at: res.paiement_verifie_at,
            })
            .eq("id", c.id);
        }
      }
      setPayeesJour((v) => v + c.total_fdj);
      toast.success(`Commande N° ${c.numero} encaissée (${LIBELLE_PAIEMENT[mode]})`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Encaissement impossible, réessayez.");
      setCommandes((l) => [c, ...l]);
      setCommandesPayees((l) => l.filter((x) => x.id !== c.id));
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold">Caisse</h1>
        <p className="text-sm text-muted-foreground">
          Commandes en attente de paiement, mises à jour en direct.
        </p>
      </div>
      <BandeauAppelsServeur restaurantId={restoId} channelSuffix="caisse" />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">À encaisser</p>
          <p className="font-display text-2xl font-extrabold">{formatFdj(aEncaisser)}</p>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Commandes en attente</p>
          <p className="font-display text-2xl font-extrabold">{commandes.length}</p>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Encaissé aujourd'hui</p>
          <p className="font-display text-2xl font-extrabold">{formatFdj(payeesJour)}</p>
        </div>
      </div>

      {commandes.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          Tout est encaissé.
        </p>
      ) : (
        <div className="space-y-3">
          {commandes.map((c) => {
            const cmdLignes = lignes[c.id] ?? [];
            return (
              <div key={c.id} className="space-y-3 rounded-2xl border bg-card p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex-1">
                    <p className="font-semibold">
                      N° {c.numero} · {libelleTable(c)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(c.created_at).toLocaleTimeString("fr-FR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      · prévu en {LIBELLE_PAIEMENT[c.mode_paiement]}
                      {c.reference_paiement ? ` · code ${c.reference_paiement}` : ""}
                    </p>
                  </div>
                  {c.statut_paiement === "echoue" ? (
                    <Badge variant="destructive">Paiement refusé</Badge>
                  ) : null}
                  <p className="font-display text-xl font-extrabold">{formatFdj(c.total_fdj)}</p>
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
                          <span className="shrink-0 text-muted-foreground">
                            {formatFdj(l.prix_unitaire_fdj * l.quantite)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="rounded-full"
                    onClick={() => setTicketCommande(c)}
                  >
                    <Printer className="size-4" /> Imprimer ticket
                  </Button>
                  <div className="flex flex-wrap gap-2">
                    {MODES.map((m) => (
                      <Button
                        key={m.v}
                        size="sm"
                        variant={m.v === c.mode_paiement ? "default" : "outline"}
                        onClick={() => void encaisser(c, m.v)}
                      >
                        <m.icone className="size-4" /> {LIBELLE_PAIEMENT[m.v]}
                      </Button>
                    ))}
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
                      <p className="font-semibold">
                        N° {c.numero} · {libelleTable(c)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(c.created_at).toLocaleTimeString("fr-FR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        · {LIBELLE_PAIEMENT[c.mode_paiement]}
                      </p>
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
    </div>
  );
}
