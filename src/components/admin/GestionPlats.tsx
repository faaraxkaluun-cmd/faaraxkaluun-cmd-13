import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Sparkles,
  Camera,
  SwitchCamera,
  ImagePlus,
  Loader2,
  Upload,
  Plus,
  Trash2,
  UtensilsCrossed,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  formatFdj,
  normaliserOptionsConfig,
  type Categorie,
  type GroupeOptionPlat,
  type Plat,
} from "@/lib/menu";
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
  stock_portions: "",
};

function creerGroupeVide(type: "unique" | "multiple" = "unique"): GroupeOptionPlat {
  return {
    id: `grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nom: type === "unique" ? "Taille" : "Suppléments",
    type,
    obligatoire: type === "unique",
    choix: [
      {
        id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        nom: "",
        prix_supplement_fdj: 0,
      },
    ],
  };
}

export function GestionPlats() {
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [plats, setPlats] = useState<Plat[]>([]);
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [form, setForm] = useState(formulaireVide);
  const [optionsForm, setOptionsForm] = useState<GroupeOptionPlat[]>([]);
  const [photoEnvoi, setPhotoEnvoi] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [recherche, setRecherche] = useState(false);

  const [platEdition, setPlatEdition] = useState<Plat | null>(null);
  const [nomEdition, setNomEdition] = useState("");
  const [descEdition, setDescEdition] = useState("");
  const [stockEdition, setStockEdition] = useState("");
  const [optionsEdition, setOptionsEdition] = useState<GroupeOptionPlat[]>([]);
  const [sauveEdition, setSauveEdition] = useState(false);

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
    const optionsNettoyees = normaliserOptionsConfig(optionsForm);
    const stockBrut = form.stock_portions.trim();
    const stockPortions = stockBrut === "" ? null : Math.max(0, Math.round(Number(stockBrut) || 0));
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
        options_config: optionsNettoyees as unknown as Json,
        stock_portions: stockPortions,
        ...(stockPortions === 0 ? { disponible: false } : {}),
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
    setOptionsForm([]);
    toast.success(`« ${form.nom.trim()} » ajouté au menu`, {
      description: categorie ? `Catégorie : ${categorie.nom}` : undefined,
    });
  }

  function ouvrirEdition(plat: Plat) {
    setPlatEdition(plat);
    setNomEdition(plat.nom);
    setDescEdition(plat.description ?? "");
    setStockEdition(
      plat.stock_portions !== null && plat.stock_portions !== undefined
        ? String(plat.stock_portions)
        : "",
    );
    setOptionsEdition(normaliserOptionsConfig(plat.options_config));
  }

  async function enregistrerEdition(e: React.FormEvent) {
    e.preventDefault();
    if (!platEdition || nomEdition.trim().length < 2 || sauveEdition) return;
    setSauveEdition(true);
    const optionsNettoyees = normaliserOptionsConfig(optionsEdition);
    const stockBrut = stockEdition.trim();
    const stockPortions = stockBrut === "" ? null : Math.max(0, Math.round(Number(stockBrut) || 0));
    const majDisponible =
      stockPortions !== null && stockPortions > 0
        ? true
        : stockPortions === 0
          ? false
          : platEdition.disponible;
    const { error } = await supabase
      .from("plats")
      .update({
        nom: nomEdition.trim(),
        description: descEdition.trim() || null,
        options_config: optionsNettoyees as unknown as Json,
        stock_portions: stockPortions,
        ...(stockPortions !== null ? { disponible: majDisponible } : {}),
      })
      .eq("id", platEdition.id);
    setSauveEdition(false);
    if (error) {
      toast.error("Modification impossible.", { description: error.message });
      return;
    }
    setPlats((actuel) =>
      actuel.map((p) =>
        p.id === platEdition.id
          ? {
              ...p,
              nom: nomEdition.trim(),
              description: descEdition.trim() || null,
              options_config: optionsNettoyees,
              stock_portions: stockPortions,
              disponible: stockPortions !== null ? majDisponible : p.disponible,
            }
          : p,
      ),
    );
    toast.success(`« ${nomEdition.trim()} » mis à jour`);
    setPlatEdition(null);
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

        <div className="grid gap-4 sm:grid-cols-2">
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
          <div className="space-y-1.5">
            <Label htmlFor="plat-stock">Stock (portions restantes — vide = illimité)</Label>
            <Input
              id="plat-stock"
              inputMode="numeric"
              value={form.stock_portions}
              onChange={(e) =>
                setForm({
                  ...form,
                  stock_portions: e.target.value.replace(/[^\d]/g, "").slice(0, 5),
                })
              }
              placeholder="Illimité"
            />
            <p className="text-xs text-muted-foreground">
              Laissez vide pour un stock illimité, ou indiquez un nombre de portions.
            </p>
          </div>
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
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" className="min-w-[100px] flex-1" asChild>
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
              <Button type="button" variant="outline" className="min-w-[100px] flex-1" asChild>
                <label className="cursor-pointer">
                  {photoEnvoi === "form" ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <SwitchCamera className="size-4" />
                  )}{" "}
                  Selfie
                  <input
                    type="file"
                    accept="image/*"
                    capture="user"
                    className="sr-only"
                    onChange={(e) => {
                      void televerser(e.target.files?.[0], null);
                      e.target.value = "";
                    }}
                  />
                </label>
              </Button>
              <Button type="button" variant="outline" className="min-w-[100px] flex-1" asChild>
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

        <EditeurOptionsPlat groupes={optionsForm} onChange={setOptionsForm} />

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
                {liste.map((plat) => {
                  const nbGroupes = normaliserOptionsConfig(plat.options_config).length;
                  return (
                    <li key={plat.id} className="flex flex-wrap items-center gap-3 p-3">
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
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <label className="flex items-center gap-1 text-xs text-muted-foreground">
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
                          {nbGroupes > 0 ? (
                            <span className="text-xs font-medium text-primary">
                              {nbGroupes} groupe{nbGroupes > 1 ? "s" : ""} d'options
                            </span>
                          ) : null}
                          {plat.stock_portions === 0 ? (
                            <Badge variant="destructive" className="rounded-full text-[11px]">
                              Stock : 0 (Épuisé)
                            </Badge>
                          ) : plat.stock_portions !== null && plat.stock_portions !== undefined ? (
                            <Badge
                              variant="outline"
                              className={cn(
                                "rounded-full text-[11px]",
                                plat.stock_portions <= 5
                                  ? "border-amber-500/60 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                  : "text-foreground",
                              )}
                            >
                              {plat.stock_portions} portion{plat.stock_portions > 1 ? "s" : ""}
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="rounded-full text-[11px] text-muted-foreground"
                            >
                              Stock illimité
                            </Badge>
                          )}
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="rounded-full text-xs"
                        onClick={() => ouvrirEdition(plat)}
                      >
                        <SlidersHorizontal className="size-3.5" />
                        Options & stock
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Photo de ${plat.nom}`}
                        asChild
                      >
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
                  );
                })}
              </ul>
            </div>
          );
        })}
      </section>

      <Dialog open={!!platEdition} onOpenChange={(v) => !v && setPlatEdition(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl sm:max-w-xl">
          <form onSubmit={enregistrerEdition} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="font-display text-xl font-bold">
                Modifier « {platEdition?.nom} »
              </DialogTitle>
              <DialogDescription>
                Ajustez le nom, la description ou les tailles, options et suppléments de ce plat.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-1.5">
              <Label htmlFor="edit-plat-nom">Nom du plat *</Label>
              <Input
                id="edit-plat-nom"
                value={nomEdition}
                onChange={(e) => setNomEdition(e.target.value)}
                maxLength={80}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-plat-desc">Description</Label>
              <Textarea
                id="edit-plat-desc"
                value={descEdition}
                onChange={(e) => setDescEdition(e.target.value)}
                maxLength={300}
                rows={2}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-plat-stock">Stock (portions restantes — vide = illimité)</Label>
              <Input
                id="edit-plat-stock"
                inputMode="numeric"
                value={stockEdition}
                onChange={(e) => setStockEdition(e.target.value.replace(/[^\d]/g, "").slice(0, 5))}
                placeholder="Illimité"
              />
              <p className="text-xs text-muted-foreground">
                Remettre un stock supérieur à 0 repasse automatiquement le plat en disponible.
              </p>
            </div>

            <EditeurOptionsPlat groupes={optionsEdition} onChange={setOptionsEdition} />

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={() => setPlatEdition(null)}
              >
                Annuler
              </Button>
              <Button
                type="submit"
                className="rounded-full"
                disabled={nomEdition.trim().length < 2 || sauveEdition}
              >
                {sauveEdition ? <Loader2 className="size-4 animate-spin" /> : null}
                Enregistrer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EditeurOptionsPlat({
  groupes,
  onChange,
}: {
  groupes: GroupeOptionPlat[];
  onChange: (suivant: GroupeOptionPlat[]) => void;
}) {
  function ajouterGroupe(type: "unique" | "multiple") {
    onChange([...groupes, creerGroupeVide(type)]);
  }

  function majGroupe(index: number, patch: Partial<GroupeOptionPlat>) {
    onChange(groupes.map((g, i) => (i === index ? { ...g, ...patch } : g)));
  }

  function supprimerGroupe(index: number) {
    onChange(groupes.filter((_, i) => i !== index));
  }

  function ajouterChoix(groupeIndex: number) {
    onChange(
      groupes.map((g, i) =>
        i === groupeIndex
          ? {
              ...g,
              choix: [
                ...g.choix,
                {
                  id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  nom: "",
                  prix_supplement_fdj: 0,
                },
              ],
            }
          : g,
      ),
    );
  }

  function majChoix(
    groupeIndex: number,
    choixIndex: number,
    patch: { nom?: string; prix_supplement_fdj?: number },
  ) {
    onChange(
      groupes.map((g, i) =>
        i === groupeIndex
          ? {
              ...g,
              choix: g.choix.map((c, j) => (j === choixIndex ? { ...c, ...patch } : c)),
            }
          : g,
      ),
    );
  }

  function supprimerChoix(groupeIndex: number, choixIndex: number) {
    onChange(
      groupes.map((g, i) =>
        i === groupeIndex ? { ...g, choix: g.choix.filter((_, j) => j !== choixIndex) } : g,
      ),
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border bg-secondary/25 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-bold">
            <SlidersHorizontal className="size-4 text-primary" />
            Options, tailles et suppléments
          </p>
          <p className="text-xs text-muted-foreground">
            Ex. Portion (Normale / Grande +500 FDJ), Cuisson ou Suppléments optionnels.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="rounded-full text-xs"
            onClick={() => ajouterGroupe("unique")}
          >
            <Plus className="size-3.5" /> Choix unique
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="rounded-full text-xs"
            onClick={() => ajouterGroupe("multiple")}
          >
            <Plus className="size-3.5" /> Suppléments multiples
          </Button>
        </div>
      </div>

      {groupes.length > 0 ? (
        <div className="space-y-3">
          {groupes.map((grp, gi) => (
            <div key={grp.id} className="space-y-3 rounded-xl border bg-background p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  value={grp.nom}
                  onChange={(e) => majGroupe(gi, { nom: e.target.value })}
                  placeholder="Nom du groupe (ex. Taille, Cuisson)"
                  className="h-8 flex-1 text-sm font-medium"
                />
                <select
                  value={grp.type}
                  onChange={(e) => {
                    const type = e.target.value === "multiple" ? "multiple" : "unique";
                    majGroupe(gi, {
                      type,
                      obligatoire: type === "multiple" ? false : grp.obligatoire,
                    });
                  }}
                  aria-label="Type de sélection"
                  className="h-8 rounded-md border bg-background px-2 text-xs font-medium"
                >
                  <option value="unique">Choix unique</option>
                  <option value="multiple">Choix multiple</option>
                </select>
                <label className="flex cursor-pointer items-center gap-1.5 text-xs">
                  <Switch
                    checked={grp.obligatoire}
                    onCheckedChange={(v) => majGroupe(gi, { obligatoire: v })}
                    className="scale-75"
                  />
                  Obligatoire
                </label>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive hover:bg-destructive/10"
                  onClick={() => supprimerGroupe(gi)}
                  aria-label="Supprimer ce groupe"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>

              <div className="space-y-2 pl-1">
                {grp.choix.map((ch, ci) => (
                  <div key={ch.id} className="flex items-center gap-2">
                    <Input
                      value={ch.nom}
                      onChange={(e) => majChoix(gi, ci, { nom: e.target.value })}
                      placeholder="Ex. Grande portion, Extra fromage"
                      className="h-8 flex-1 text-xs"
                    />
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-muted-foreground">+</span>
                      <Input
                        type="number"
                        min={0}
                        step={50}
                        value={ch.prix_supplement_fdj}
                        onChange={(e) =>
                          majChoix(gi, ci, {
                            prix_supplement_fdj: Math.max(
                              0,
                              Math.round(Number(e.target.value) || 0),
                            ),
                          })
                        }
                        aria-label="Supplément en FDJ"
                        className="h-8 w-20 text-xs"
                      />
                      <span className="text-xs text-muted-foreground">FDJ</span>
                    </div>
                    {grp.choix.length > 1 ? (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-7 text-muted-foreground hover:text-destructive"
                        onClick={() => supprimerChoix(gi, ci)}
                        aria-label="Retirer ce choix"
                      >
                        <X className="size-3.5" />
                      </Button>
                    ) : null}
                  </div>
                ))}
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-xs text-primary"
                  onClick={() => ajouterChoix(gi)}
                >
                  <Plus className="size-3" /> Ajouter un choix
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
