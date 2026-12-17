import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Gift, Phone, Plus, Save, Tag, Trash2, Users } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { formatFdj, type CodePromo, type FideliteClient, type TypeRemise } from "@/lib/menu";
import { useEspace } from "@/lib/use-espace";

type ConfigFidelite = {
  fidelite_active: boolean;
  fidelite_seuil_commandes: number;
  fidelite_type_remise: TypeRemise;
  fidelite_valeur_remise: number;
};

export function GestionPromosFidelite() {
  const espace = useEspace();
  const restoId = espace?.restaurant?.id;

  const [chargement, setChargement] = useState(true);
  const [promos, setPromos] = useState<CodePromo[]>([]);
  const [clients, setClients] = useState<FideliteClient[]>([]);
  const [fidelite, setFidelite] = useState<ConfigFidelite>({
    fidelite_active: false,
    fidelite_seuil_commandes: 5,
    fidelite_type_remise: "pourcentage",
    fidelite_valeur_remise: 10,
  });

  // Formulaire nouveau code promo
  const [code, setCode] = useState("");
  const [typeRemise, setTypeRemise] = useState<TypeRemise>("pourcentage");
  const [valeurRemise, setValeurRemise] = useState("10");
  const [minimumCommande, setMinimumCommande] = useState("0");
  const [dateFin, setDateFin] = useState("");
  const [maxUtilisations, setMaxUtilisations] = useState("");
  const [creationPromo, setCreationPromo] = useState(false);
  const [sauvFidelite, setSauvFidelite] = useState(false);

  const chargerTout = useCallback(async () => {
    if (!restoId) {
      setChargement(false);
      return;
    }
    setChargement(true);
    const [{ data: r }, { data: p }, { data: c }] = await Promise.all([
      supabase
        .from("restaurants")
        .select(
          "fidelite_active, fidelite_seuil_commandes, fidelite_type_remise, fidelite_valeur_remise",
        )
        .eq("id", restoId)
        .single(),
      supabase
        .from("codes_promo")
        .select("*")
        .eq("restaurant_id", restoId)
        .order("created_at", { ascending: false }),
      supabase
        .from("fidelite_clients")
        .select("*")
        .eq("restaurant_id", restoId)
        .order("nb_commandes", { ascending: false }),
    ]);

    if (r) {
      setFidelite({
        fidelite_active: Boolean(r.fidelite_active),
        fidelite_seuil_commandes: Math.max(1, Number(r.fidelite_seuil_commandes ?? 5)),
        fidelite_type_remise:
          r.fidelite_type_remise === "montant_fixe" ? "montant_fixe" : "pourcentage",
        fidelite_valeur_remise: Math.max(1, Number(r.fidelite_valeur_remise ?? 10)),
      });
    }
    setPromos((p as CodePromo[]) ?? []);
    setClients((c as FideliteClient[]) ?? []);
    setChargement(false);
  }, [restoId]);

  useEffect(() => {
    void chargerTout();
  }, [chargerTout]);

  if (espace && !restoId) {
    return (
      <p className="rounded-3xl border p-6 text-sm text-muted-foreground">
        Ce compte n'est rattaché à aucun restaurant.
      </p>
    );
  }

  async function creerPromo(e: React.FormEvent) {
    e.preventDefault();
    if (!restoId || creationPromo) return;
    const codeNet = code.trim().toUpperCase().replace(/\s+/g, "");
    const valeurNum = Math.round(Number(valeurRemise) || 0);
    const minNum = Math.max(0, Math.round(Number(minimumCommande) || 0));
    const maxNum = maxUtilisations.trim() ? Math.max(1, Math.round(Number(maxUtilisations))) : null;

    if (codeNet.length < 3) {
      toast.error("Le code promo doit contenir au moins 3 caractères.");
      return;
    }
    if (valeurNum <= 0 || (typeRemise === "pourcentage" && valeurNum > 100)) {
      toast.error(
        typeRemise === "pourcentage"
          ? "Le pourcentage doit être compris entre 1 et 100 %."
          : "Le montant de la remise doit être supérieur à 0 FDJ.",
      );
      return;
    }

    setCreationPromo(true);
    const { data, error } = await supabase
      .from("codes_promo")
      .insert({
        restaurant_id: restoId,
        code: codeNet,
        type_remise: typeRemise,
        valeur_remise: valeurNum,
        minimum_commande_fdj: minNum,
        date_fin: dateFin.trim() ? dateFin.trim() : null,
        max_utilisations: maxNum,
        actif: true,
      })
      .select()
      .single();
    setCreationPromo(false);

    if (error || !data) {
      toast.error(
        error?.code === "23505"
          ? "Ce code promo existe déjà pour ce restaurant."
          : "Impossible de créer le code promo.",
      );
      return;
    }

    setPromos((prev) => [data as CodePromo, ...prev]);
    setCode("");
    setValeurRemise("10");
    setMinimumCommande("0");
    setDateFin("");
    setMaxUtilisations("");
    toast.success(`Code promo ${codeNet} créé.`);
  }

  async function basculerPromo(promo: CodePromo, actif: boolean) {
    setPromos((prev) => prev.map((p) => (p.id === promo.id ? { ...p, actif } : p)));
    const { error } = await supabase.from("codes_promo").update({ actif }).eq("id", promo.id);
    if (error) {
      setPromos((prev) => prev.map((p) => (p.id === promo.id ? { ...p, actif: promo.actif } : p)));
      toast.error("Mise à jour impossible.");
    } else {
      toast.success(actif ? `Code ${promo.code} activé.` : `Code ${promo.code} désactivé.`);
    }
  }

  async function supprimerPromo(promo: CodePromo) {
    const avant = promos;
    setPromos((prev) => prev.filter((p) => p.id !== promo.id));
    const { error } = await supabase.from("codes_promo").delete().eq("id", promo.id);
    if (error) {
      setPromos(avant);
      toast.error("Suppression impossible.");
    } else {
      toast.success(`Code ${promo.code} supprimé.`);
    }
  }

  async function enregistrerFidelite(e: React.FormEvent) {
    e.preventDefault();
    if (!restoId || sauvFidelite) return;
    const seuil = Math.max(1, Math.round(fidelite.fidelite_seuil_commandes || 5));
    const valeur = Math.max(1, Math.round(fidelite.fidelite_valeur_remise || 10));
    const valeurBornee =
      fidelite.fidelite_type_remise === "pourcentage" ? Math.min(100, valeur) : valeur;

    setSauvFidelite(true);
    const { error } = await supabase
      .from("restaurants")
      .update({
        fidelite_active: fidelite.fidelite_active,
        fidelite_seuil_commandes: seuil,
        fidelite_type_remise: fidelite.fidelite_type_remise,
        fidelite_valeur_remise: valeurBornee,
      })
      .eq("id", restoId);
    setSauvFidelite(false);

    if (error) {
      toast.error("Impossible d'enregistrer les paramètres de fidélité.");
      return;
    }
    setFidelite((prev) => ({
      ...prev,
      fidelite_seuil_commandes: seuil,
      fidelite_valeur_remise: valeurBornee,
    }));
    toast.success("Programme de fidélité mis à jour.");
  }

  if (chargement) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 w-full rounded-3xl" />
        <Skeleton className="h-44 w-full rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-3xl border bg-card p-5">
        <div className="flex items-center gap-2">
          <Tag className="size-5 text-primary" />
          <h2 className="font-display text-xl font-bold">Codes promo</h2>
        </div>

        <form
          onSubmit={(e) => void creerPromo(e)}
          className="grid gap-3 rounded-2xl border bg-background p-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <div className="space-y-1">
            <Label htmlFor="promo-code">Code promo</Label>
            <Input
              id="promo-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Ex. RAMADAN20"
              className="uppercase"
              required
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="promo-type">Type de remise</Label>
            <select
              id="promo-type"
              value={typeRemise}
              onChange={(e) => setTypeRemise(e.target.value as TypeRemise)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="pourcentage">Pourcentage (%)</option>
              <option value="montant_fixe">Montant fixe (FDJ)</option>
            </select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="promo-valeur">
              Valeur ({typeRemise === "pourcentage" ? "%" : "FDJ"})
            </Label>
            <Input
              id="promo-valeur"
              type="number"
              min={1}
              max={typeRemise === "pourcentage" ? 100 : undefined}
              value={valeurRemise}
              onChange={(e) => setValeurRemise(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="promo-min">Minimum d'achat (FDJ)</Label>
            <Input
              id="promo-min"
              type="number"
              min={0}
              value={minimumCommande}
              onChange={(e) => setMinimumCommande(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="promo-date-fin">Date de fin (optionnel)</Label>
            <Input
              id="promo-date-fin"
              type="date"
              value={dateFin}
              onChange={(e) => setDateFin(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="promo-max-uses">Limite d'utilisations (optionnel)</Label>
            <Input
              id="promo-max-uses"
              type="number"
              min={1}
              value={maxUtilisations}
              onChange={(e) => setMaxUtilisations(e.target.value)}
              placeholder="Illimité"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <Button type="submit" className="rounded-full" disabled={creationPromo}>
              <Plus className="size-4" />
              {creationPromo ? "Création…" : "Créer le code promo"}
            </Button>
          </div>
        </form>

        {promos.length === 0 ? (
          <p className="rounded-2xl border border-dashed py-8 text-center text-sm text-muted-foreground">
            Aucun code promo créé pour le moment.
          </p>
        ) : (
          <div className="space-y-2">
            {promos.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-background p-3.5"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="rounded-full font-mono text-xs">{p.code}</Badge>
                    <Badge variant="secondary" className="rounded-full">
                      {p.type_remise === "pourcentage"
                        ? `-${p.valeur_remise} %`
                        : `-${formatFdj(p.valeur_remise)}`}
                    </Badge>
                    {!p.actif ? (
                      <Badge variant="outline" className="rounded-full text-muted-foreground">
                        Inactif
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Min : {formatFdj(p.minimum_commande_fdj)} · Utilisations :{" "}
                    {p.utilisations_actuelles}
                    {p.max_utilisations !== null ? ` / ${p.max_utilisations}` : " (illimité)"}
                    {p.date_fin
                      ? ` · Fin le ${new Date(`${p.date_fin}T00:00:00`).toLocaleDateString("fr-FR")}`
                      : ""}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Switch checked={p.actif} onCheckedChange={(v) => void basculerPromo(p, v)} />
                    {p.actif ? "Actif" : "Inactif"}
                  </label>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="rounded-full text-destructive hover:bg-destructive/10"
                    onClick={() => void supprimerPromo(p)}
                    aria-label={`Supprimer ${p.code}`}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-3xl border bg-card p-5">
        <div className="flex items-center gap-2">
          <Gift className="size-5 text-primary" />
          <h2 className="font-display text-xl font-bold">Programme de fidélité par téléphone</h2>
        </div>

        <form onSubmit={(e) => void enregistrerFidelite(e)} className="space-y-4">
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border bg-background p-3.5 text-sm font-medium">
            <Switch
              checked={fidelite.fidelite_active}
              onCheckedChange={(v) => setFidelite((prev) => ({ ...prev, fidelite_active: v }))}
            />
            Activer la carte de fidélité par numéro de téléphone dans le panier client
          </label>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label htmlFor="fid-seuil">Nombre de commandes pour récompense</Label>
              <Input
                id="fid-seuil"
                type="number"
                min={1}
                max={50}
                value={fidelite.fidelite_seuil_commandes}
                disabled={!fidelite.fidelite_active}
                onChange={(e) =>
                  setFidelite((prev) => ({
                    ...prev,
                    fidelite_seuil_commandes: Math.max(1, Number(e.target.value) || 1),
                  }))
                }
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="fid-type">Type de récompense</Label>
              <select
                id="fid-type"
                value={fidelite.fidelite_type_remise}
                disabled={!fidelite.fidelite_active}
                onChange={(e) =>
                  setFidelite((prev) => ({
                    ...prev,
                    fidelite_type_remise: e.target.value as TypeRemise,
                  }))
                }
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                <option value="pourcentage">Pourcentage (%)</option>
                <option value="montant_fixe">Montant fixe (FDJ)</option>
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="fid-valeur">
                Récompense ({fidelite.fidelite_type_remise === "pourcentage" ? "%" : "FDJ"})
              </Label>
              <Input
                id="fid-valeur"
                type="number"
                min={1}
                max={fidelite.fidelite_type_remise === "pourcentage" ? 100 : undefined}
                value={fidelite.fidelite_valeur_remise}
                disabled={!fidelite.fidelite_active}
                onChange={(e) =>
                  setFidelite((prev) => ({
                    ...prev,
                    fidelite_valeur_remise: Math.max(1, Number(e.target.value) || 1),
                  }))
                }
              />
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Règle actuelle :{" "}
            <strong className="text-foreground">
              -
              {fidelite.fidelite_type_remise === "pourcentage"
                ? `${fidelite.fidelite_valeur_remise} %`
                : formatFdj(fidelite.fidelite_valeur_remise)}
            </strong>{" "}
            débloqués toutes les{" "}
            <strong className="text-foreground">{fidelite.fidelite_seuil_commandes}</strong>{" "}
            commandes passées avec le même numéro.
          </p>

          <Button type="submit" className="rounded-full" disabled={sauvFidelite}>
            <Save className="size-4" />
            {sauvFidelite ? "Enregistrement…" : "Enregistrer la fidélité"}
          </Button>
        </form>
      </section>

      <section className="space-y-4 rounded-3xl border bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="size-5 text-primary" />
            <h2 className="font-display text-xl font-bold">Clients fidèles ({clients.length})</h2>
          </div>
        </div>

        {clients.length === 0 ? (
          <p className="rounded-2xl border border-dashed py-8 text-center text-sm text-muted-foreground">
            Aucun client enregistré pour le moment. Les numéros apparaîtront automatiquement dès que
            vos clients saisiront leur téléphone au panier.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border bg-background">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-secondary/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Téléphone</th>
                  <th className="px-4 py-3">Commandes</th>
                  <th className="px-4 py-3">Total dépensé</th>
                  <th className="px-4 py-3">Récompenses</th>
                  <th className="px-4 py-3">Dernière visite</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {clients.map((cl) => (
                  <tr key={cl.id}>
                    <td className="px-4 py-3 font-mono font-semibold">
                      <Phone className="mr-1.5 inline size-3.5 text-primary" />
                      {cl.telephone}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <span className="font-bold">{cl.nb_commandes}</span>
                      <span className="ml-1.5 text-xs text-muted-foreground">
                        ({cl.nb_commandes % Math.max(1, fidelite.fidelite_seuil_commandes)}/
                        {fidelite.fidelite_seuil_commandes})
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums">
                      {formatFdj(cl.total_depense_fdj)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {cl.recompenses_disponibles > 0 ? (
                          <Badge className="rounded-full">{cl.recompenses_disponibles} dispo</Badge>
                        ) : (
                          <Badge variant="outline" className="rounded-full text-muted-foreground">
                            0 dispo
                          </Badge>
                        )}
                        {cl.recompenses_utilisees > 0 ? (
                          <Badge variant="secondary" className="rounded-full">
                            {cl.recompenses_utilisees} utilisée
                            {cl.recompenses_utilisees > 1 ? "s" : ""}
                          </Badge>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {cl.derniere_commande_at
                        ? new Date(cl.derniere_commande_at).toLocaleDateString("fr-FR")
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
