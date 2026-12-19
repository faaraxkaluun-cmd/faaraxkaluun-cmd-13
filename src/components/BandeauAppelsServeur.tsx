import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { BellRing, Check, Receipt, UserCheck } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { heureCourte, ilYA, jouerBip, vibrerAlerte, type AppelServeur } from "@/lib/menu";

export function BandeauAppelsServeur({
  restaurantId,
  channelSuffix = "defaut",
}: {
  restaurantId?: string | undefined;
  channelSuffix?: string;
}) {
  const [appels, setAppels] = useState<AppelServeur[]>([]);
  const [traitementId, setTraitementId] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const charger = useCallback(async () => {
    let requete = supabase
      .from("appels_serveur")
      .select("*")
      .eq("statut", "en_attente")
      .order("created_at", { ascending: true });
    if (restaurantId) {
      requete = requete.eq("restaurant_id", restaurantId);
    }
    const { data, error } = await requete;
    if (!error && data) {
      setAppels(data as AppelServeur[]);
    }
  }, [restaurantId]);

  useEffect(() => {
    void charger();
    const versEnLigne = () => {
      void charger();
    };
    window.addEventListener("online", versEnLigne);
    return () => {
      window.removeEventListener("online", versEnLigne);
    };
  }, [charger]);

  useEffect(() => {
    const timer = window.setInterval(() => setTick((n) => n + 1), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const ch = supabase
      .channel(`appels-serveur-${channelSuffix}-${restaurantId ?? "all"}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "appels_serveur",
          ...(restaurantId ? { filter: `restaurant_id=eq.${restaurantId}` } : {}),
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const nouveau = payload.new as AppelServeur;
            if (nouveau.statut !== "en_attente") return;
            if (restaurantId && nouveau.restaurant_id !== restaurantId) return;
            setAppels((actuel) =>
              actuel.some((a) => a.id === nouveau.id) ? actuel : [...actuel, nouveau],
            );
            jouerBip();
            vibrerAlerte();
            toast.warning(
              nouveau.type === "addition"
                ? `Table ${nouveau.numero_table} demande l'addition`
                : `Table ${nouveau.numero_table} appelle le serveur`,
              { duration: 10000 },
            );
          } else if (payload.eventType === "UPDATE") {
            const maj = payload.new as AppelServeur;
            if (maj.statut !== "en_attente") {
              setAppels((actuel) => actuel.filter((a) => a.id !== maj.id));
            } else {
              setAppels((actuel) =>
                actuel.some((a) => a.id === maj.id)
                  ? actuel.map((a) => (a.id === maj.id ? maj : a))
                  : [...actuel, maj],
              );
            }
          } else if (payload.eventType === "DELETE") {
            const ancien = payload.old as { id?: string } | null;
            if (ancien?.id) {
              setAppels((actuel) => actuel.filter((a) => a.id !== ancien.id));
            }
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(ch);
    };
  }, [restaurantId, channelSuffix]);

  async function marquerTraite(appel: AppelServeur) {
    setTraitementId(appel.id);
    const precedent = appels;
    setAppels((actuel) => actuel.filter((a) => a.id !== appel.id));
    const { error } = await supabase
      .from("appels_serveur")
      .update({
        statut: "traite",
        traite_at: new Date().toISOString(),
      })
      .eq("id", appel.id);
    setTraitementId(null);
    if (error) {
      setAppels(precedent);
      toast.error("Impossible de marquer cet appel comme traité.");
      return;
    }
    toast.success(`Appel Table ${appel.numero_table} traité`);
  }

  if (appels.length === 0) return null;

  return (
    <section
      aria-label="Appels serveur en attente"
      className="rounded-3xl border-2 border-amber-500/70 bg-amber-500/10 p-4 shadow-sm"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-full bg-amber-500 text-white animate-pulse">
            <BellRing className="size-4" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-foreground">
              Appels en salle ({appels.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              Demandes prioritaires des clients en temps réel
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {appels.map((appel) => {
          const estAddition = appel.type === "addition";
          return (
            <div
              key={appel.id}
              className={cn(
                "flex items-center justify-between gap-3 rounded-2xl border bg-card p-3 shadow-xs",
                estAddition ? "border-amber-500/60" : "border-primary/40",
              )}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge className="rounded-full bg-sidebar text-sidebar-primary hover:bg-sidebar">
                    Table {appel.numero_table}
                  </Badge>
                  <Badge
                    variant={estAddition ? "default" : "secondary"}
                    className={cn(
                      "rounded-full text-xs",
                      estAddition && "bg-amber-600 text-white hover:bg-amber-600",
                    )}
                  >
                    {estAddition ? (
                      <>
                        <Receipt className="mr-1 size-3" /> Addition
                      </>
                    ) : (
                      <>
                        <UserCheck className="mr-1 size-3" /> Serveur
                      </>
                    )}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {heureCourte(appel.created_at)} · {ilYA(appel.created_at)}
                </p>
                {appel.note ? (
                  <p className="truncate text-xs font-medium text-foreground">{appel.note}</p>
                ) : null}
              </div>

              <Button
                type="button"
                size="sm"
                className="shrink-0 rounded-full"
                disabled={traitementId === appel.id}
                onClick={() => void marquerTraite(appel)}
              >
                <Check className="size-4" />
                Traité
              </Button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
