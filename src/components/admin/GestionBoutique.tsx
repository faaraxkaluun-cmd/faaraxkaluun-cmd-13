import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Camera, Clock, ExternalLink, Plus, Store } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useEspace } from "@/lib/use-espace";
import { estRestaurantOuvert, JOURS_SEMAINE, type Categorie } from "@/lib/menu";
import { GestionOffres } from "@/components/admin/GestionOffres";

type Infos = {
  nom: string;
  slug: string;
  description: string;
  logo_url: string;
  photo_url: string;
  horaires: string;
  horaires_auto: boolean;
  heure_ouverture: string;
  heure_fermeture: string;
  jours_fermes: number[];
  adresse: string;
  telephone: string;
  livraison_active: boolean;
  frais_livraison_fdj: number;
  boutique_active: boolean;
  statut_abonnement: string;
};

async function compresserImageBoutique(fichier: File, maxLargeur: number): Promise<Blob> {
  const bitmap = await createImageBitmap(fichier);
  try {
    const ratio = bitmap.width > maxLargeur ? maxLargeur / bitmap.width : 1;
    const largeur = Math.max(1, Math.round(bitmap.width * ratio));
    const hauteur = Math.max(1, Math.round(bitmap.height * ratio));
    const canvas = document.createElement("canvas");
    canvas.width = largeur;
    canvas.height = hauteur;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas indisponible");
    ctx.drawImage(bitmap, 0, 0, largeur, hauteur);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Image illisible"))),
        "image/jpeg",
        0.85,
      );
    });
  } finally {
    bitmap.close();
  }
}

/** Réglages de la boutique en ligne et des catégories du restaurant connecté. */
export function GestionBoutique() {
  const espace = useEspace();
  const restoId = espace?.restaurant?.id;
  const [infos, setInfos] = useState<Infos | null>(null);
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [nouvelleCat, setNouvelleCat] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [uploadEnCours, setUploadEnCours] = useState<"logo_url" | "photo_url" | null>(null);

  useEffect(() => {
    if (!restoId) return;
    void (async () => {
      const [{ data: r }, { data: c }] = await Promise.all([
        supabase
          .from("restaurants")
          .select(
            "nom, slug, description, logo_url, photo_url, horaires, horaires_auto, heure_ouverture, heure_fermeture, jours_fermes, adresse, telephone, livraison_active, frais_livraison_fdj, boutique_active, statut_abonnement",
          )
          .eq("id", restoId)
          .single(),
        supabase.from("categories").select("*").eq("restaurant_id", restoId).order("ordre"),
      ]);
      if (r)
        setInfos({
          nom: r.nom,
          slug: r.slug,
          description: r.description ?? "",
          logo_url: r.logo_url ?? "",
          photo_url: r.photo_url ?? "",
          horaires: r.horaires ?? "",
          horaires_auto: r.horaires_auto ?? false,
          heure_ouverture: (r.heure_ouverture ?? "11:00").slice(0, 5),
          heure_fermeture: (r.heure_fermeture ?? "23:00").slice(0, 5),
          jours_fermes: Array.isArray(r.jours_fermes) ? r.jours_fermes : [],
          adresse: r.adresse ?? "",
          telephone: r.telephone ?? "",
          livraison_active: r.livraison_active,
          frais_livraison_fdj: r.frais_livraison_fdj,
          boutique_active: r.boutique_active,
          statut_abonnement: r.statut_abonnement,
        });
      setCategories((c as Categorie[]) ?? []);
    })();
  }, [restoId]);

  if (espace && !restoId) {
    return (
      <p className="rounded-3xl border p-6 text-sm text-muted-foreground">
        Ce compte n'est rattaché à aucun restaurant.
      </p>
    );
  }
  if (!infos || !restoId) return null;

  const suspendu = infos.statut_abonnement === "suspendu" || infos.statut_abonnement === "expire";

  const maj = <K extends keyof Infos>(k: K, v: Infos[K]) => setInfos({ ...infos, [k]: v });

  async function televerserImage(
    champ: "logo_url" | "photo_url",
    e: React.ChangeEvent<HTMLInputElement>,
  ) {
    const fichier = e.target.files?.[0];
    e.target.value = "";
    if (!fichier || !restoId) return;

    setUploadEnCours(champ);
    try {
      const blob = await compresserImageBoutique(fichier, champ === "logo_url" ? 600 : 1200);
      const chemin = `${restoId}/boutique-${champ === "logo_url" ? "logo" : "couverture"}-${crypto.randomUUID()}.jpg`;
      const { error: upErr } = await supabase.storage
        .from("plats")
        .upload(chemin, blob, { contentType: "image/jpeg" });
      if (upErr) throw upErr;

      const { data: signed, error: signErr } = await supabase.storage
        .from("plats")
        .createSignedUrl(chemin, 315360000);
      if (signErr || !signed) throw signErr ?? new Error("Lien indisponible");

      setInfos((prev) => (prev ? { ...prev, [champ]: signed.signedUrl } : prev));
      toast.success("Image importée. Cliquez sur Enregistrer la boutique pour valider.");
    } catch {
      toast.error("Impossible d'envoyer l'image.");
    } finally {
      setUploadEnCours(null);
    }
  }

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault();
    if (!infos || !restoId) return;
    setEnvoi(true);
    const { error } = await supabase
      .from("restaurants")
      .update({
        nom: infos.nom.trim(),
        description: infos.description.trim() || null,
        logo_url: infos.logo_url.trim() || null,
        photo_url: infos.photo_url.trim() || null,
        horaires: infos.horaires.trim() || null,
        horaires_auto: infos.horaires_auto,
        heure_ouverture: infos.heure_ouverture || "11:00",
        heure_fermeture: infos.heure_fermeture || "23:00",
        jours_fermes: infos.jours_fermes,
        adresse: infos.adresse.trim() || null,
        telephone: infos.telephone.trim() || null,
        boutique_active: suspendu ? false : infos.boutique_active,
        livraison_active: infos.livraison_active,
        frais_livraison_fdj: Math.max(0, Math.round(infos.frais_livraison_fdj)),
      })
      .eq("id", restoId);
    setEnvoi(false);
    if (error) toast.error("Enregistrement impossible.");
    else toast.success("Boutique mise à jour.");
  }

  async function ajouterCategorie(e: React.FormEvent) {
    e.preventDefault();
    const nom = nouvelleCat.trim();
    if (!nom || !restoId) return;
    const { data, error } = await supabase
      .from("categories")
      .insert({ nom, ordre: categories.length, restaurant_id: restoId })
      .select()
      .single();
    if (error || !data) {
      toast.error("Catégorie non créée.");
      return;
    }
    setCategories((l) => [...l, data as Categorie]);
    setNouvelleCat("");
    toast.success(`Catégorie « ${nom} » créée.`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border bg-card p-5">
        <div className="flex items-center gap-3">
          <Store className="size-5 text-primary" />
          <div>
            <p className="font-semibold">Votre boutique en ligne</p>
            <p className="font-mono text-xs text-muted-foreground">/restaurant/{infos.slug}</p>
          </div>
          <Badge variant={!suspendu && infos.boutique_active ? "default" : "destructive"}>
            {suspendu
              ? "Suspendue par la plateforme"
              : infos.boutique_active
                ? "En ligne"
                : "Fermée"}
          </Badge>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/restaurant/$slug" params={{ slug: infos.slug }} target="_blank">
            <ExternalLink className="size-4" /> Voir la boutique
          </Link>
        </Button>
      </div>

      <form
        onSubmit={enregistrer}
        className="grid gap-4 rounded-3xl border bg-card p-5 md:grid-cols-2"
      >
        <div className="space-y-1.5">
          <Label>Nom</Label>
          <Input value={infos.nom} onChange={(e) => maj("nom", e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label>Téléphone</Label>
          <Input value={infos.telephone} onChange={(e) => maj("telephone", e.target.value)} />
        </div>
        <div className="space-y-1.5 md:col-span-2">
          <Label>Description</Label>
          <Textarea
            value={infos.description}
            onChange={(e) => maj("description", e.target.value)}
            rows={3}
            placeholder="Cuisine, spécialités, ambiance…"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Adresse</Label>
          <Input value={infos.adresse} onChange={(e) => maj("adresse", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Horaires</Label>
          <Input
            value={infos.horaires}
            onChange={(e) => maj("horaires", e.target.value)}
            placeholder="Tous les jours, 11 h – 23 h"
          />
        </div>

        <div className="space-y-2">
          <Label>Logo du restaurant</Label>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border bg-background px-3 py-2 text-xs font-medium hover:bg-accent">
              <Camera className="size-4" />
              {uploadEnCours === "logo_url" ? "Envoi…" : "Choisir une photo"}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={uploadEnCours !== null}
                onChange={(e) => void televerserImage("logo_url", e)}
              />
            </label>
            {infos.logo_url ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => maj("logo_url", "")}>
                Retirer
              </Button>
            ) : null}
          </div>
          {infos.logo_url ? (
            <img
              src={infos.logo_url}
              alt="Aperçu du logo"
              className="size-16 rounded-2xl border object-cover"
            />
          ) : null}
          <Input
            value={infos.logo_url}
            onChange={(e) => maj("logo_url", e.target.value)}
            placeholder="Ou collez une URL https://…"
          />
        </div>

        <div className="space-y-2">
          <Label>Photo de couverture</Label>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border bg-background px-3 py-2 text-xs font-medium hover:bg-accent">
              <Camera className="size-4" />
              {uploadEnCours === "photo_url" ? "Envoi…" : "Choisir une photo"}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={uploadEnCours !== null}
                onChange={(e) => void televerserImage("photo_url", e)}
              />
            </label>
            {infos.photo_url ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => maj("photo_url", "")}>
                Retirer
              </Button>
            ) : null}
          </div>
          {infos.photo_url ? (
            <img
              src={infos.photo_url}
              alt="Aperçu de la couverture"
              className="h-24 w-full rounded-2xl border object-cover"
            />
          ) : null}
          <Input
            value={infos.photo_url}
            onChange={(e) => maj("photo_url", e.target.value)}
            placeholder="Ou collez une URL https://…"
          />
        </div>

        <label className="flex items-center gap-3 text-sm md:col-span-2">
          <Switch
            checked={!suspendu && infos.boutique_active}
            disabled={suspendu}
            onCheckedChange={(v) => maj("boutique_active", v)}
          />
          Boutique en ligne ouverte aux commandes
        </label>

        <div className="space-y-4 rounded-2xl border bg-secondary/25 p-4 md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-3 text-sm font-medium">
              <Switch
                checked={infos.horaires_auto}
                onCheckedChange={(v) => maj("horaires_auto", v)}
              />
              <span className="flex items-center gap-1.5">
                <Clock className="size-4 text-primary" />
                Ouverture / fermeture automatique selon les horaires
              </span>
            </label>
            {infos.horaires_auto ? (
              <Badge
                variant={estRestaurantOuvert(infos).ouvert ? "default" : "secondary"}
                className="rounded-full"
              >
                {estRestaurantOuvert(infos).ouvert
                  ? "Ouvert (heure de Djibouti)"
                  : "Fermé actuellement"}
              </Badge>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="heure-ouverture">Heure d'ouverture</Label>
              <Input
                id="heure-ouverture"
                type="time"
                value={infos.heure_ouverture}
                disabled={!infos.horaires_auto}
                onChange={(e) => maj("heure_ouverture", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="heure-fermeture">Heure de fermeture</Label>
              <Input
                id="heure-fermeture"
                type="time"
                value={infos.heure_fermeture}
                disabled={!infos.horaires_auto}
                onChange={(e) => maj("heure_fermeture", e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Jours de fermeture hebdomadaires</Label>
            <div className="flex flex-wrap gap-2">
              {JOURS_SEMAINE.map((jour) => {
                const coche = infos.jours_fermes.includes(jour.valeur);
                return (
                  <label
                    key={jour.valeur}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                      !infos.horaires_auto && "cursor-not-allowed opacity-50",
                      coche
                        ? "border-destructive bg-destructive/10 text-destructive"
                        : "bg-background text-foreground hover:bg-accent",
                    )}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      disabled={!infos.horaires_auto}
                      checked={coche}
                      onChange={() => {
                        const suivants = coche
                          ? infos.jours_fermes.filter((j) => j !== jour.valeur)
                          : [...infos.jours_fermes, jour.valeur];
                        maj("jours_fermes", suivants);
                      }}
                    />
                    {jour.nom}
                  </label>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              Fuseau horaire Africa/Djibouti (UTC+3). Gère aussi une fermeture après minuit (ex.
              18:00 → 02:00).
            </p>
          </div>
        </div>

        <label className="flex items-center gap-3 text-sm">
          <Switch
            checked={infos.livraison_active}
            onCheckedChange={(v) => maj("livraison_active", v)}
          />{" "}
          Proposer la livraison
        </label>
        <div className="space-y-1.5">
          <Label>Frais de livraison (FDJ)</Label>
          <Input
            type="number"
            min={0}
            value={infos.frais_livraison_fdj}
            onChange={(e) => maj("frais_livraison_fdj", Number(e.target.value) || 0)}
            disabled={!infos.livraison_active}
          />
        </div>
        <Button type="submit" disabled={envoi || uploadEnCours !== null} className="md:col-span-2">
          {envoi ? "Enregistrement…" : "Enregistrer la boutique"}
        </Button>
      </form>

      <div className="space-y-3 rounded-3xl border bg-card p-5">
        <p className="font-semibold">Catégories du menu</p>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <Badge key={c.id} variant="secondary">
              {c.nom}
            </Badge>
          ))}
        </div>
        <form onSubmit={ajouterCategorie} className="flex gap-2">
          <Input
            value={nouvelleCat}
            onChange={(e) => setNouvelleCat(e.target.value)}
            placeholder="Nouvelle catégorie"
            className="max-w-xs"
          />
          <Button type="submit" variant="outline">
            <Plus className="size-4" /> Créer
          </Button>
        </form>
      </div>

      <GestionOffres restoId={restoId} />
    </div>
  );
}
