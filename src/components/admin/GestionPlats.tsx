import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Sparkles,
  Camera,
  ImagePlus,
  Loader2,
  Upload,
  Plus,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatFdj, type Categorie, type Plat } from "@/lib/menu";
import { envoyerPhotoPlat } from "@/lib/photo-plat";
import { useEspace } from "@/lib/use-espace";
import { suggererPhoto } from "@/lib/suggestion-photo";
import { resoudreImagePlat } from "@/components/PhotoPlatFlottante";

function restaurantDe(cats: Categorie[]) {
  return cats[0]?.restaurant_id ?? "";
}

const formulaireVide = {
  nom: "",
  description: "",
  prix: "",
  categorie_id: "",
  image_url: "",
};

export function GestionPlats() {
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [plats, setPlats] = useState<Plat[]>([]);
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [form, setForm] = useState(formulaireVide);
  const [photoEnvoi, setPhotoEnvoi] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [recherche, setRecherche] = useState(false);
  const espace = useEspace();

  async function chercherSuggestion() {
    setRecherche(true);
    const url = await suggererPhoto(form.nom);
    setRecherche(false);
    if (url) setSuggestion(url);
    else toast.info("Aucune photo trouvée pour ce nom.");
  }
  const restoId = espace?.restaurant?.id ?? "";

  async function televerser(fichier: File | undefined, cible: Plat | null) {
    if (!fichier) return;
    const rid = cible?.restaurant_id ?? (restoId || restaurantDe(categories));
    if (!rid) {
      toast.error("Créez d'abord une catégorie.");
      return;
    }
    setPhotoEnvoi(cible?.id ?? "form");
    try {
      const url = await envoyerPhotoPlat(fichier, rid);
      if (cible) {
        const { error } = await supabase
          .from("plats")
          .update({ image_url: url })
          .eq("id", cible.id);
        if (error) throw error;
        setPlats((a) => a.map((p) => (p.id === cible.id ? { ...p, image_url: url } : p)));
        toast.success(`Photo de « ${cible.nom} » mise à jour`);
      } else setForm((f) => ({ ...f, image_url: url }));
    } catch (e) {
      toast.error("Photo non envoyée.", { description: (e as Error).message });
    } finally {
      setPhotoEnvoi(null);
    }
  }

  const charger = useCallback(async () => {
    if (!restoId) return;
    const [{ data: cats }, { data: plts }] = await Promise.all([
      supabase.from("categories").select("*").eq("restaurant_id", restoId).order("ordre"),
      supabase.from("plats").select("*").eq("restaurant_id", restoId).order("ordre"),
    ]);
    setCategories((cats as Categorie[]) ?? []);
    setPlats((plts as Plat[]) ?? []);
    setChargement(false);
  }, [restoId]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const prixNombre = useMemo(() => {
    const n = Number(String(form.prix).replace(/[^\d]/g, ""));
    return Number.isFinite(n) ? n : 0;
  }, [form.prix]);

  const valide = form.nom.trim().length >= 2 && prixNombre > 0 && form.categorie_id !== "";

  async function ajouterPlat(e: React.FormEvent) {
    e.preventDefault();
    if (!valide || envoi) return;
    if (!navigator.onLine) {
      toast.error("Connexion requise pour ajouter un plat.");
      return;
    }
    setEnvoi(true);
    const categorie = categories.find((c) => c.id === form.categorie_id);
    const ordre = plats.filter((p) => p.categorie_id === form.categorie_id).length;
    const { data, error } = await supabase
      .from("plats")
      .insert({
        restaurant_id: restoId || categorie?.restaurant_id || "",
        nom: form.nom.trim(),
        description: form.description.trim() || null,
        prix_fdj: prixNombre,
        categorie_id: form.categorie_id,
        image_url: form.image_url.trim() || null,
        ordre,
      })
      .select()
      .single();
    setEnvoi(false);
    if (error) {
      toast.error("Impossible d'ajouter le plat.", { description: error.message });
      return;
    }
    setPlats((actuel) => [...actuel, data as Plat]);
    setForm(formulaireVide);
    toast.success(`« ${form.nom.trim()} » ajouté au menu`, {
      description: categorie ? `Catégorie : ${categorie.nom}` : undefined,
    });
  }

  async function basculerDisponible(plat: Plat, disponible: boolean) {
    setPlats((actuel) => actuel.map((p) => (p.id === plat.id ? { ...p, disponible } : p)));
    const { error } = await supabase.from("plats").update({ disponible }).eq("id", plat.id);
    if (error) {
      setPlats((actuel) => actuel.map((p) => (p.id === plat.id ? plat : p)));
      toast.error("Mise à jour impossible.");
    }
  }

  async function changerPrix(plat: Plat, valeur: string) {
    const prix = Math.round(Number(valeur));
    if (!Number.isFinite(prix) || prix < 0 || prix === plat.prix_fdj) return;
    setPlats((actuel) => actuel.map((p) => (p.id === plat.id ? { ...p, prix_fdj: prix } : p)));
    const { error } = await supabase.from("plats").update({ prix_fdj: prix }).eq("id", plat.id);
    if (error) {
      setPlats((actuel) => actuel.map((p) => (p.id === plat.id ? plat : p)));
      toast.error("Prix non modifié.");
    } else toast.success(`Prix de « ${plat.nom} » : ${formatFdj(prix)}`);
  }

  async function supprimerPlat(plat: Plat) {
    const { error } = await supabase.from("plats").delete().eq("id", plat.id);
    if (error) {
      toast.error("Suppression impossible.", { description: error.message });
      return;
    }
    setPlats((actuel) => actuel.filter((p) => p.id !== plat.id));
    toast.success(`« ${plat.nom} » retiré du menu.`);
  }

  if (chargement) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-64 w-full rounded-3xl" />
        <Skeleton className="h-32 w-full rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Formulaire d'ajout */}
      <form onSubmit={ajouterPlat} className="space-y-4 rounded-3xl border bg-card p-5 shadow-sm">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <Plus className="size-5 text-primary" /> Ajouter un plat
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="plat-nom">Nom du plat *</Label>
            <Input
              id="plat-nom"
              value={form.nom}
              onChange={(e) => setForm({ ...form, nom: e.target.value })}
              placeholder="Ex. Skoudehkaris"
              maxLength={80}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plat-prix">Prix (DJF) *</Label>
            <Input
              id="plat-prix"
              inputMode="numeric"
              value={form.prix}
              onChange={(e) =>
                setForm({ ...form, prix: e.target.value.replace(/[^\d]/g, "").slice(0, 7) })
              }
              placeholder="Ex. 1500"
              required
            />
            {prixNombre > 0 && (
              <p className="text-xs text-muted-foreground">{formatFdj(prixNombre)}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="plat-description">Description</Label>
          <Textarea
            id="plat-description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Ingrédients, accompagnement…"
            maxLength={300}
            rows={2}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Catégorie *</Label>
            <Select
              value={form.categorie_id}
              onValueChange={(v) => setForm({ ...form, categorie_id: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choisir une catégorie" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.nom}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Photo du plat</Label>
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" asChild>
                <label className="cursor-pointer">
                  {photoEnvoi === "form" ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Camera className="size-4" />
                  )}{" "}
                  Prendre
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={(e) => {
                      void televerser(e.target.files?.[0], null);
                      e.target.value = "";
                    }}
                  />
                </label>
              </Button>
              <Button type="button" variant="outline" className="flex-1" asChild>
                <label className="cursor-pointer">
                  <Upload className="size-4" /> Importer
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      void televerser(e.target.files?.[0], null);
                      e.target.value = "";
                    }}
                  />
                </label>
              </Button>
            </div>
          </div>
        </div>

        {!form.image_url.trim() && form.nom.trim().length >= 2 && (
          <div className="space-y-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void chercherSuggestion()}
              disabled={recherche}
            >
              {recherche ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}{" "}
              Suggérer une photo
            </Button>
            {suggestion && (
              <div className="flex items-end gap-3">
                <img
                  src={suggestion}
                  alt="Photo suggérée"
                  className="aspect-[4/3] w-48 rounded-2xl object-cover"
                />
                <div className="flex flex-col gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setForm((f) => ({ ...f, image_url: suggestion }));
                      setSuggestion(null);
                    }}
                  >
                    Utiliser
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setSuggestion(null)}
                  >
                    Ignorer
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {form.image_url.trim() && (
          <img
            src={form.image_url.trim()}
            alt="Aperçu du plat"
            className="aspect-[4/3] w-full max-w-sm rounded-2xl object-cover"
            onError={(e) => ((e.target as HTMLImageElement).style.display = "none")}
          />
        )}

        <Button type="submit" className="w-full rounded-full" disabled={!valide || envoi}>
          {envoi ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
          Ajouter au menu
        </Button>
      </form>

      {/* Liste des plats existants */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <UtensilsCrossed className="size-5 text-primary" /> Plats au menu ({plats.length})
        </h2>
        {categories.map((categorie) => {
          const liste = plats.filter((p) => p.categorie_id === categorie.id);
          if (liste.length === 0) return null;
          return (
            <div key={categorie.id} className="overflow-hidden rounded-3xl border bg-card">
              <div className="border-b bg-secondary/50 px-4 py-2.5 text-sm font-semibold">
                {categorie.nom}
              </div>
              <ul className="divide-y">
                {liste.map((plat) => (
                  <li key={plat.id} className="flex items-center gap-3 p-3">
                    {resoudreImagePlat(plat.image_url) ? (
                      <img
                        src={resoudreImagePlat(plat.image_url) ?? ""}
                        alt={plat.nom}
                        className="size-12 rounded-xl object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <span className="grid size-12 place-items-center rounded-xl bg-secondary text-muted-foreground">
                        <UtensilsCrossed className="size-5" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          "truncate font-medium",
                          !plat.disponible && "text-muted-foreground line-through",
                        )}
                      >
                        {plat.nom}
                      </p>
                      <label className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <Input
                          type="number"
                          min={0}
                          defaultValue={plat.prix_fdj}
                          aria-label={`Prix de ${plat.nom}`}
                          className="h-7 w-24 text-xs"
                          onBlur={(e) => void changerPrix(plat, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                          }}
                        />
                        FDJ
                      </label>
                    </div>
                    <Button size="icon" variant="ghost" aria-label={`Photo de ${plat.nom}`} asChild>
                      <label className="cursor-pointer">
                        {photoEnvoi === plat.id ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Camera className="size-4" />
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => {
                            void televerser(e.target.files?.[0], plat);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </Button>
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                      {plat.disponible ? "Dispo" : "Épuisé"}
                      <Switch
                        checked={plat.disponible}
                        onCheckedChange={(v) => void basculerDisponible(plat, v)}
                        aria-label={`Disponibilité de ${plat.nom}`}
                      />
                    </label>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-destructive hover:bg-destructive/10"
                          aria-label={`Supprimer ${plat.nom}`}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Supprimer « {plat.nom} » ?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Le plat sera retiré définitivement du menu. Les commandes déjà passées
                            conservent leur historique.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Annuler</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => void supprimerPlat(plat)}
                          >
                            Supprimer
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>
    </div>
  );
}
