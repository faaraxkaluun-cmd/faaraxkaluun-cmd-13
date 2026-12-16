import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ExternalLink, Plus, Store } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatFdj } from "@/lib/menu";
import { LIBELLE_ABONNEMENT, STATUTS_ABONNEMENT, slugifier } from "@/lib/abonnement";

export const Route = createFileRoute("/_authenticated/plateforme")({
  head: () => ({
    meta: [
      { title: "Plateforme — Speedy Menu Pro" },
      { name: "description", content: "Tableau de bord global des restaurants abonnés." },
      { property: "og:title", content: "Plateforme — Speedy Menu Pro" },
      { property: "og:description", content: "Gestion des restaurants et des abonnements." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Plateforme,
});

type Resto = {
  id: string;
  nom: string;
  slug: string;
  telephone: string | null;
  adresse: string | null;
  statut_abonnement: string;
  boutique_active: boolean;
  created_at: string;
};

function Plateforme() {
  const [restos, setRestos] = useState<Resto[]>([]);
  const [stats, setStats] = useState<Record<string, { n: number; ca: number }>>({});
  const [employes, setEmployes] = useState<Record<string, number>>({});
  const [nom, setNom] = useState("");
  const [tel, setTel] = useState("");

  async function charger() {
    const [r, c, p] = await Promise.all([
      supabase
        .from("restaurants")
        .select("id, nom, slug, telephone, adresse, statut_abonnement, boutique_active, created_at")
        .order("created_at", { ascending: false }),
      supabase.from("commandes").select("restaurant_id, total_fdj, statut"),
      supabase.from("profiles").select("restaurant_id"),
    ]);
    setRestos((r.data as Resto[]) ?? []);
    const s: Record<string, { n: number; ca: number }> = {};
    for (const x of c.data ?? []) {
      const e = (s[x.restaurant_id] ??= { n: 0, ca: 0 });
      e.n++;
      if (x.statut !== "annulee") e.ca += x.total_fdj;
    }
    setStats(s);
    const em: Record<string, number> = {};
    for (const x of p.data ?? [])
      if (x.restaurant_id) em[x.restaurant_id] = (em[x.restaurant_id] ?? 0) + 1;
    setEmployes(em);
  }

  useEffect(() => {
    void charger();
  }, []);

  const totaux = useMemo(() => {
    const t = { actifs: 0, essai: 0, suspendus: 0, ca: 0, commandes: 0 };
    for (const r of restos) {
      if (r.statut_abonnement === "actif") t.actifs++;
      else if (r.statut_abonnement === "essai") t.essai++;
      else t.suspendus++;
    }
    for (const v of Object.values(stats)) {
      t.ca += v.ca;
      t.commandes += v.n;
    }
    return t;
  }, [restos, stats]);

  async function changerStatut(id: string, statut: string) {
    const { error } = await supabase
      .from("restaurants")
      .update({ statut_abonnement: statut })
      .eq("id", id);
    if (error) {
      toast.error("Mise à jour impossible.");
      return;
    }
    setRestos((l) => l.map((r) => (r.id === id ? { ...r, statut_abonnement: statut } : r)));
    toast.success(`Abonnement : ${LIBELLE_ABONNEMENT[statut]}`);
  }

  async function basculerBoutique(id: string, actif: boolean) {
    const { error } = await supabase
      .from("restaurants")
      .update({ boutique_active: actif })
      .eq("id", id);
    if (error) {
      toast.error("Mise à jour impossible.");
      return;
    }
    setRestos((l) => l.map((r) => (r.id === id ? { ...r, boutique_active: actif } : r)));
    toast.success(actif ? "Boutique activée" : "Boutique désactivée");
  }

  async function creer(e: React.FormEvent) {
    e.preventDefault();
    const base = slugifier(nom);
    if (!base) return;
    const slug = restos.some((r) => r.slug === base)
      ? `${base}-${Date.now().toString(36).slice(-4)}`
      : base;
    const { error } = await supabase
      .from("restaurants")
      .insert({ nom: nom.trim(), slug, telephone: tel || null, statut_abonnement: "essai" });
    if (error) {
      toast.error("Création impossible.");
      return;
    }
    setNom("");
    setTel("");
    toast.success("Restaurant créé. Ajoutez son gérant depuis la gestion des employés.");
    void charger();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold">Plateforme</h1>
        <p className="text-sm text-muted-foreground">
          Tous les restaurants abonnés à Speedy Menu Pro.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ["Restaurants", restos.length],
          ["Abonnés actifs", totaux.actifs],
          ["En essai", totaux.essai],
          ["Commandes", totaux.commandes],
          ["Volume traité", formatFdj(totaux.ca)],
        ].map(([l, v]) => (
          <div key={l} className="rounded-2xl border bg-card p-4">
            <p className="text-xs text-muted-foreground">{l}</p>
            <p className="mt-1 font-display text-2xl font-extrabold">{v}</p>
          </div>
        ))}
      </div>

      <form onSubmit={creer} className="flex flex-wrap gap-2 rounded-2xl border bg-card p-4">
        <Input
          className="max-w-xs"
          placeholder="Nom du nouveau restaurant"
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          required
        />
        <Input
          className="max-w-[12rem]"
          placeholder="Téléphone"
          value={tel}
          onChange={(e) => setTel(e.target.value)}
        />
        <Button type="submit">
          <Plus className="size-4" /> Ajouter
        </Button>
      </form>

      <div className="space-y-3">
        {restos.map((r) => (
          <div
            key={r.id}
            className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4"
          >
            <Store className="size-5 text-primary" />
            <div className="min-w-48 flex-1">
              <p className="font-semibold">{r.nom}</p>
              <p className="text-xs text-muted-foreground">
                /r/{r.slug} · {r.telephone ?? "—"} · inscrit le{" "}
                {new Date(r.created_at).toLocaleDateString("fr-FR")}
              </p>
            </div>
            <div className="text-xs text-muted-foreground">
              {stats[r.id]?.n ?? 0} commandes · {formatFdj(stats[r.id]?.ca ?? 0)} ·{" "}
              {employes[r.id] ?? 0} comptes
            </div>
            <Badge
              variant={
                r.statut_abonnement === "actif"
                  ? "default"
                  : r.statut_abonnement === "essai"
                    ? "secondary"
                    : "destructive"
              }
            >
              {LIBELLE_ABONNEMENT[r.statut_abonnement] ?? r.statut_abonnement}
            </Badge>
            <select
              aria-label="Statut d'abonnement"
              className="h-9 rounded-md border bg-background px-2 text-sm"
              value={r.statut_abonnement}
              onChange={(e) => void changerStatut(r.id, e.target.value)}
            >
              {STATUTS_ABONNEMENT.map((s) => (
                <option key={s} value={s}>
                  {LIBELLE_ABONNEMENT[s]}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant={r.boutique_active ? "outline" : "destructive"}
              onClick={() => void basculerBoutique(r.id, !r.boutique_active)}
            >
              {r.boutique_active ? "Boutique en ligne" : "Boutique désactivée"}
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/restaurant/$slug" params={{ slug: r.slug }} target="_blank">
                <ExternalLink className="size-3.5" /> Boutique
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link
                to="/r/$slug"
                params={{ slug: r.slug }}
                search={{ table: undefined }}
                target="_blank"
              >
                <ExternalLink className="size-3.5" /> Menu
              </Link>
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
