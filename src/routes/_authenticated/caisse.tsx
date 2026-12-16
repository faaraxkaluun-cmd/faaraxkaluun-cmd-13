import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Banknote, Smartphone, Wallet } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  formatFdj,
  LIBELLE_PAIEMENT,
  type Commande,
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
  const [payeesJour, setPayeesJour] = useState(0);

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
      setCommandes(liste.filter((c) => c.statut_paiement !== "paye"));
      const debut = new Date();
      debut.setHours(0, 0, 0, 0);
      setPayeesJour(
        liste
          .filter((c) => c.statut_paiement === "paye" && new Date(c.created_at) >= debut)
          .reduce((s, c) => s + c.total_fdj, 0),
      );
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
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [espace, restoId]);

  const aEncaisser = useMemo(() => commandes.reduce((s, c) => s + c.total_fdj, 0), [commandes]);

  async function encaisser(c: Commande, mode: ModePaiement) {
    setCommandes((l) => l.filter((x) => x.id !== c.id));
    try {
      if (mode === "especes") {
        const { error } = await supabase
          .from("commandes")
          .update({
            statut_paiement: "paye",
            mode_paiement: "especes",
            paiement_verifie_at: new Date().toISOString(),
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
          {commandes.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4"
            >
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
              <div className="flex gap-2">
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
          ))}
        </div>
      )}
    </div>
  );
}
