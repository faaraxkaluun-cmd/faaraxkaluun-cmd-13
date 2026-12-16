import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Tag, Trash2 } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import type { Tables } from "@/integrations/supabase/types";
import { dateCourte } from "@/lib/offres";

type Offre = Tables<"offres">;
const aujourdhui = () => new Date().toISOString().slice(0, 10);

/** Création et activation des offres affichées sur le menu QR. */
export function GestionOffres({ restoId }: { restoId: string }) {
  const [offres, setOffres] = useState<Offre[]>([]);
  const [form, setForm] = useState({
    titre: "",
    description: "",
    badge: "Offre",
    date_debut: aujourdhui(),
    date_fin: "",
  });

  useEffect(() => {
    void supabase
      .from("offres")
      .select("*")
      .eq("restaurant_id", restoId)
      .order("date_fin")
      .then(({ data }) => setOffres(data ?? []));
  }, [restoId]);

  async function creer(e: React.FormEvent) {
    e.preventDefault();
    if (!form.titre.trim() || !form.date_fin) return;
    if (form.date_fin < form.date_debut) {
      toast.error("La date de fin précède la date de début.");
      return;
    }
    const { data, error } = await supabase
      .from("offres")
      .insert({
        restaurant_id: restoId,
        titre: form.titre.trim(),
        description: form.description.trim() || null,
        badge: form.badge.trim() || "Offre",
        date_debut: form.date_debut,
        date_fin: form.date_fin,
      })
      .select()
      .single();
    if (error || !data) {
      toast.error("Offre non créée.");
      return;
    }
    setOffres((l) => [...l, data]);
    setForm({ titre: "", description: "", badge: "Offre", date_debut: aujourdhui(), date_fin: "" });
    toast.success("Offre publiée sur le menu QR.");
  }

  async function basculer(o: Offre, actif: boolean) {
    setOffres((l) => l.map((x) => (x.id === o.id ? { ...x, actif } : x)));
    const { error } = await supabase.from("offres").update({ actif }).eq("id", o.id);
    if (error) toast.error("Mise à jour impossible.");
  }

  async function supprimer(id: string) {
    const { error } = await supabase.from("offres").delete().eq("id", id);
    if (error) {
      toast.error("Suppression impossible.");
      return;
    }
    setOffres((l) => l.filter((x) => x.id !== id));
  }

  const jour = aujourdhui();
  return (
    <div className="space-y-3 rounded-3xl border bg-card p-5">
      <p className="flex items-center gap-2 font-semibold">
        <Tag className="size-4 text-primary" /> Offres du menu QR
      </p>
      {offres.map((o) => {
        const etat =
          o.date_fin < jour
            ? "Expirée"
            : o.date_debut > jour
              ? "À venir"
              : o.actif
                ? "Visible"
                : "Masquée";
        return (
          <div
            key={o.id}
            className="flex flex-wrap items-center gap-3 rounded-2xl border p-3 text-sm"
          >
            <Badge variant="secondary">{o.badge}</Badge>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{o.titre}</p>
              <p className="text-xs text-muted-foreground">
                Du {dateCourte(o.date_debut)} au {dateCourte(o.date_fin)} · {etat}
              </p>
            </div>
            <Switch
              checked={o.actif}
              onCheckedChange={(v) => void basculer(o, v)}
              aria-label="Afficher l'offre"
            />
            <Button
              size="icon"
              variant="ghost"
              onClick={() => void supprimer(o.id)}
              aria-label="Supprimer"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        );
      })}
      <form onSubmit={creer} className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1.5 md:col-span-2">
          <Label>Titre</Label>
          <Input
            value={form.titre}
            onChange={(e) => setForm({ ...form, titre: e.target.value })}
            placeholder="1 boisson offerte pour toute grillade"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Conditions</Label>
          <Input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Du lundi au jeudi, 12 h – 15 h"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Badge</Label>
          <Input
            value={form.badge}
            onChange={(e) => setForm({ ...form, badge: e.target.value })}
            placeholder="Remise, Offert, Formule…"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Début</Label>
          <Input
            type="date"
            value={form.date_debut}
            onChange={(e) => setForm({ ...form, date_debut: e.target.value })}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Fin</Label>
          <Input
            type="date"
            value={form.date_fin}
            min={form.date_debut}
            onChange={(e) => setForm({ ...form, date_fin: e.target.value })}
            required
          />
        </div>
        <Button type="submit" variant="outline" className="md:col-span-2">
          <Plus className="size-4" /> Ajouter l'offre
        </Button>
      </form>
    </div>
  );
}
