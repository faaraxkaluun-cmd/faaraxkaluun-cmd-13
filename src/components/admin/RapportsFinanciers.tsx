import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import {
  Banknote,
  BarChart3,
  Calendar,
  Download,
  FileSpreadsheet,
  Landmark,
  Printer,
  ShoppingBag,
  Smartphone,
  Tag,
  TrendingUp,
  Trophy,
  Wallet,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  formatFdj,
  LIBELLE_PAIEMENT,
  LIBELLE_STATUT,
  LIBELLE_STATUT_PAIEMENT,
  libelleTable,
  MODES_PAIEMENT_ORDRE,
  type Commande,
  type LigneCommande,
  type ModePaiement,
  type PaiementAddition,
} from "@/lib/menu";
import { useEspace } from "@/lib/use-espace";

function iconePourMode(mode: ModePaiement) {
  if (mode === "especes") return Banknote;
  if (mode === "waafi") return Wallet;
  if (mode === "cacpay" || mode === "eab" || mode === "bcipay") return Landmark;
  return Smartphone;
}

type PeriodeType = "aujourdhui" | "7jours" | "mois" | "mois_dernier" | "personnalise";

const PERIODES: { valeur: PeriodeType; label: string }[] = [
  { valeur: "aujourdhui", label: "Aujourd'hui" },
  { valeur: "7jours", label: "7 jours" },
  { valeur: "mois", label: "Ce mois" },
  { valeur: "mois_dernier", label: "Mois dernier" },
  { valeur: "personnalise", label: "Dates personnalisées" },
];

function dateIsoLocale(d: Date): string {
  const annee = d.getFullYear();
  const mois = String(d.getMonth() + 1).padStart(2, "0");
  const jour = String(d.getDate()).padStart(2, "0");
  return `${annee}-${mois}-${jour}`;
}

function bornesPeriode(
  periode: PeriodeType,
  dateDebutPerso: string,
  dateFinPerso: string,
): { debut: Date; fin: Date; libelle: string } {
  const maintenant = new Date();
  const finAuj = new Date(
    maintenant.getFullYear(),
    maintenant.getMonth(),
    maintenant.getDate(),
    23,
    59,
    59,
    999,
  );
  const debAuj = new Date(
    maintenant.getFullYear(),
    maintenant.getMonth(),
    maintenant.getDate(),
    0,
    0,
    0,
    0,
  );

  if (periode === "aujourdhui") {
    return {
      debut: debAuj,
      fin: finAuj,
      libelle: `Aujourd'hui (${debAuj.toLocaleDateString("fr-FR")})`,
    };
  }
  if (periode === "7jours") {
    const d = new Date(debAuj);
    d.setDate(d.getDate() - 6);
    return {
      debut: d,
      fin: finAuj,
      libelle: `7 derniers jours (${d.toLocaleDateString("fr-FR")} – ${debAuj.toLocaleDateString("fr-FR")})`,
    };
  }
  if (periode === "mois") {
    const d = new Date(maintenant.getFullYear(), maintenant.getMonth(), 1, 0, 0, 0, 0);
    return {
      debut: d,
      fin: finAuj,
      libelle: `Ce mois (${d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })})`,
    };
  }
  if (periode === "mois_dernier") {
    const d = new Date(maintenant.getFullYear(), maintenant.getMonth() - 1, 1, 0, 0, 0, 0);
    const f = new Date(maintenant.getFullYear(), maintenant.getMonth(), 0, 23, 59, 59, 999);
    return {
      debut: d,
      fin: f,
      libelle: `Mois dernier (${d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })})`,
    };
  }

  const dStr = dateDebutPerso || dateIsoLocale(debAuj);
  const fStr = dateFinPerso || dateIsoLocale(debAuj);
  const [da, dm, dj] = dStr.split("-").map(Number);
  const [fa, fm, fj] = fStr.split("-").map(Number);
  const d = new Date(da || maintenant.getFullYear(), (dm || 1) - 1, dj || 1, 0, 0, 0, 0);
  const f = new Date(fa || maintenant.getFullYear(), (fm || 1) - 1, fj || 1, 23, 59, 59, 999);
  if (d > f) {
    return {
      debut: f,
      fin: d,
      libelle: `Du ${f.toLocaleDateString("fr-FR")} au ${d.toLocaleDateString("fr-FR")}`,
    };
  }
  return {
    debut: d,
    fin: f,
    libelle: `Du ${d.toLocaleDateString("fr-FR")} au ${f.toLocaleDateString("fr-FR")}`,
  };
}

function echapperCsv(val: string | number | null | undefined): string {
  const s = val === null || val === undefined ? "" : String(val);
  if (/[;"\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function RapportsFinanciers() {
  const espace = useEspace();
  const restoId = espace?.restaurant?.id;
  const nomResto = espace?.restaurant?.nom ?? "Restaurant";

  const aujourdHuiStr = useMemo(() => dateIsoLocale(new Date()), []);
  const [periode, setPeriode] = useState<PeriodeType>("aujourdhui");
  const [dateDebut, setDateDebut] = useState<string>(aujourdHuiStr);
  const [dateFin, setDateFin] = useState<string>(aujourdHuiStr);

  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [lignes, setLignes] = useState<LigneCommande[]>([]);
  const [paiementsPartiels, setPaiementsPartiels] = useState<PaiementAddition[]>([]);
  const [chargement, setChargement] = useState(true);
  const [monte, setMonte] = useState(false);

  useEffect(() => {
    setMonte(true);
    return () => {
      if (typeof document !== "undefined") {
        document.body.classList.remove("impression-rapport-active");
      }
    };
  }, []);

  const bornes = useMemo(
    () => bornesPeriode(periode, dateDebut, dateFin),
    [periode, dateDebut, dateFin],
  );

  const chargerDonnees = useCallback(async () => {
    setChargement(true);
    const debutIso = bornes.debut.toISOString();
    const finIso = bornes.fin.toISOString();

    let qCmd = supabase
      .from("commandes")
      .select("*")
      .gte("created_at", debutIso)
      .lte("created_at", finIso)
      .order("created_at", { ascending: false })
      .limit(1000);
    if (restoId) qCmd = qCmd.eq("restaurant_id", restoId);

    const { data: cmdsData, error: errCmd } = await qCmd;
    if (errCmd) {
      toast.error("Impossible de charger les données du rapport.");
      setChargement(false);
      return;
    }

    const listeCmds = (cmdsData as Commande[]) ?? [];
    setCommandes(listeCmds);

    const ids = listeCmds.map((c) => c.id);
    if (ids.length === 0) {
      setLignes([]);
      setPaiementsPartiels([]);
      setChargement(false);
      return;
    }

    const [{ data: lignesData }, { data: partsData }] = await Promise.all([
      supabase.from("lignes_commande").select("*").in("commande_id", ids),
      supabase.from("paiements_addition").select("*").in("commande_id", ids),
    ]);

    setLignes((lignesData as LigneCommande[]) ?? []);
    setPaiementsPartiels((partsData as PaiementAddition[]) ?? []);
    setChargement(false);
  }, [bornes.debut, bornes.fin, restoId]);

  useEffect(() => {
    void chargerDonnees();
  }, [chargerDonnees]);

  const stats = useMemo(() => {
    const valides = commandes.filter((c) => {
      if (c.statut === "annulee") return false;
      const t = new Date(c.created_at).getTime();
      return t >= bornes.debut.getTime() && t <= bornes.fin.getTime();
    });

    const payees = valides.filter((c) => c.statut_paiement === "paye");

    const paiementsParCmd = new Map<string, PaiementAddition[]>();
    paiementsPartiels.forEach((p) => {
      const arr = paiementsParCmd.get(p.commande_id) ?? [];
      arr.push(p);
      paiementsParCmd.set(p.commande_id, arr);
    });

    const parMode: Record<ModePaiement, { montant: number; nbTransactions: number }> = {
      dmoney: { montant: 0, nbTransactions: 0 },
      waafi: { montant: 0, nbTransactions: 0 },
      cacpay: { montant: 0, nbTransactions: 0 },
      sabapay: { montant: 0, nbTransactions: 0 },
      eab: { montant: 0, nbTransactions: 0 },
      bcipay: { montant: 0, nbTransactions: 0 },
      especes: { montant: 0, nbTransactions: 0 },
    };

    let caEncaisse = 0;
    valides.forEach((c) => {
      const parts = paiementsParCmd.get(c.id) ?? [];
      if (parts.length > 0) {
        let sommeParts = 0;
        parts.forEach((p) => {
          const m = Math.max(0, p.montant_fdj);
          sommeParts += m;
          const cible = parMode[p.mode_paiement];
          if (cible) {
            cible.montant += m;
            cible.nbTransactions += 1;
          }
          caEncaisse += m;
        });
        if (c.statut_paiement === "paye" && sommeParts < c.total_fdj) {
          const solde = c.total_fdj - sommeParts;
          const cible = parMode[c.mode_paiement];
          if (cible) {
            cible.montant += solde;
            cible.nbTransactions += 1;
          }
          caEncaisse += solde;
        }
      } else if (c.statut_paiement === "paye") {
        const m = Math.max(0, c.total_fdj);
        const cible = parMode[c.mode_paiement];
        if (cible) {
          cible.montant += m;
          cible.nbTransactions += 1;
        }
        caEncaisse += m;
      }
    });

    const totalCommandesPayees = payees.reduce((s, c) => s + Math.max(0, c.total_fdj), 0);
    const panierMoyen = payees.length > 0 ? Math.round(totalCommandesPayees / payees.length) : 0;
    const totalRemises = valides.reduce((s, c) => s + Math.max(0, c.remise_fdj ?? 0), 0);

    const validesSet = new Set(valides.map((c) => c.id));
    const mapPlats = new Map<string, { nom: string; quantite: number; ca: number }>();
    lignes.forEach((l) => {
      if (!validesSet.has(l.commande_id)) return;
      const cle = l.plat_id ?? l.nom_plat;
      const existant = mapPlats.get(cle);
      const caLigne = l.quantite * l.prix_unitaire_fdj;
      if (existant) {
        existant.quantite += l.quantite;
        existant.ca += caLigne;
      } else {
        mapPlats.set(cle, { nom: l.nom_plat, quantite: l.quantite, ca: caLigne });
      }
    });

    const topPlats = [...mapPlats.values()]
      .sort((a, b) => b.quantite - a.quantite || b.ca - a.ca)
      .slice(0, 10);

    return {
      valides,
      payees,
      caEncaisse,
      nbCommandesPayees: payees.length,
      panierMoyen,
      totalRemises,
      parMode,
      topPlats,
    };
  }, [commandes, lignes, paiementsPartiels, bornes.debut, bornes.fin]);

  function exporterCsv() {
    const lignesCsv: string[] = [];
    const ajout = (...cols: (string | number | null | undefined)[]) => {
      lignesCsv.push(cols.map(echapperCsv).join(";"));
    };

    ajout("RAPPORT FINANCIER", nomResto);
    ajout("Période", bornes.libelle);
    ajout("Généré le", new Date().toLocaleString("fr-FR"));
    lignesCsv.push("");

    ajout("INDICATEURS CLÉS", "Valeur");
    ajout("Chiffre d'affaires encaissé (FDJ)", stats.caEncaisse);
    ajout("Nombre de commandes payées", stats.nbCommandesPayees);
    ajout("Panier moyen (FDJ)", stats.panierMoyen);
    ajout("Total remises accordées (FDJ)", stats.totalRemises);
    lignesCsv.push("");

    ajout("RÉPARTITION PAR MODE DE PAIEMENT", "Montant encaissé (FDJ)", "Transactions", "Part (%)");
    MODES_PAIEMENT_ORDRE.forEach((m) => {
      const info = stats.parMode[m];
      const pct = stats.caEncaisse > 0 ? Math.round((info.montant / stats.caEncaisse) * 100) : 0;
      ajout(LIBELLE_PAIEMENT[m], info.montant, info.nbTransactions, `${pct}%`);
    });
    lignesCsv.push("");

    ajout("TOP 10 DES PLATS LES PLUS VENDUS", "Quantité", "Chiffre d'affaires (FDJ)");
    stats.topPlats.forEach((p, idx) => {
      ajout(`${idx + 1}. ${p.nom}`, p.quantite, p.ca);
    });
    lignesCsv.push("");

    ajout(
      "N° Commande",
      "Date",
      "Heure",
      "Table / Type",
      "Statut commande",
      "Statut paiement",
      "Mode de paiement",
      "Montant payé (FDJ)",
      "Remise (FDJ)",
      "Code promo",
      "Total (FDJ)",
    );
    stats.valides.forEach((c) => {
      const d = new Date(c.created_at);
      ajout(
        c.numero,
        d.toLocaleDateString("fr-FR"),
        d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
        libelleTable(c),
        LIBELLE_STATUT[c.statut],
        LIBELLE_STATUT_PAIEMENT[c.statut_paiement],
        LIBELLE_PAIEMENT[c.mode_paiement],
        c.statut_paiement === "paye" ? c.total_fdj : (c.montant_paye_fdj ?? 0),
        c.remise_fdj ?? 0,
        c.code_promo_utilise ?? "",
        c.total_fdj,
      );
    });

    const contenu = `\uFEFF${lignesCsv.join("\r\n")}`;
    const blob = new Blob([contenu], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rapport-financier-${periode}-${dateIsoLocale(new Date())}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Export Excel (.csv) téléchargé.");
  }

  function imprimerPdf() {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    document.body.classList.add("impression-rapport-active");
    const nettoyer = () => {
      document.body.classList.remove("impression-rapport-active");
      window.removeEventListener("afterprint", nettoyer);
    };
    window.addEventListener("afterprint", nettoyer);
    window.setTimeout(() => {
      window.print();
    }, 50);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border bg-card p-5">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold">
            <BarChart3 className="size-5 text-primary" />
            Rapports financiers
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{bornes.libelle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            disabled={chargement}
            onClick={exporterCsv}
          >
            <FileSpreadsheet className="size-4 text-success" />
            Exporter Excel (.csv)
          </Button>
          <Button
            type="button"
            className="rounded-full"
            disabled={chargement}
            onClick={imprimerPdf}
          >
            <Printer className="size-4" />
            Exporter PDF / Imprimer rapport
          </Button>
        </div>
      </div>

      <div className="space-y-3 rounded-3xl border bg-card p-4">
        <div className="flex flex-wrap gap-2">
          {PERIODES.map((p) => (
            <button
              key={p.valeur}
              type="button"
              onClick={() => setPeriode(p.valeur)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm",
                periode === p.valeur
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background hover:bg-secondary",
              )}
            >
              <Calendar className="size-3.5" />
              {p.label}
            </button>
          ))}
        </div>

        {periode === "personnalise" ? (
          <div className="grid gap-3 border-t pt-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="rapport-debut" className="text-xs">
                Date de début
              </Label>
              <Input
                id="rapport-debut"
                type="date"
                value={dateDebut}
                onChange={(e) => setDateDebut(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="rapport-fin" className="text-xs">
                Date de fin
              </Label>
              <Input
                id="rapport-fin"
                type="date"
                value={dateFin}
                onChange={(e) => setDateFin(e.target.value)}
              />
            </div>
          </div>
        ) : null}
      </div>

      {chargement ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-3xl" />
          ))}
        </div>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="CA encaissé"
              valeur={formatFdj(stats.caEncaisse)}
              icone={TrendingUp}
              accent="text-primary"
            />
            <KpiCard
              label="Commandes payées"
              valeur={String(stats.nbCommandesPayees)}
              icone={ShoppingBag}
            />
            <KpiCard label="Panier moyen" valeur={formatFdj(stats.panierMoyen)} icone={Download} />
            <KpiCard label="Remises accordées" valeur={formatFdj(stats.totalRemises)} icone={Tag} />
          </section>

          <section className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-4 rounded-3xl border bg-card p-5">
              <h3 className="font-display text-lg font-bold">Répartition par mode de paiement</h3>
              <p className="text-xs text-muted-foreground">
                Inclut les paiements complets et chaque part enregistrée lors d'une division
                d'addition.
              </p>
              <div className="space-y-3">
                {MODES_PAIEMENT_ORDRE.map((mode) => {
                  const Icone = iconePourMode(mode);
                  const info = stats.parMode[mode];
                  const pct =
                    stats.caEncaisse > 0 ? Math.round((info.montant / stats.caEncaisse) * 100) : 0;
                  return (
                    <div key={mode} className="space-y-1.5 rounded-2xl border bg-background p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-sm font-semibold">
                          <Icone className="size-4 text-primary" />
                          {LIBELLE_PAIEMENT[mode]}
                        </span>
                        <span className="font-display font-bold tabular-nums">
                          {formatFdj(info.montant)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>
                          {info.nbTransactions} transaction{info.nbTransactions > 1 ? "s" : ""}
                        </span>
                        <span className="tabular-nums">{pct} %</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4 rounded-3xl border bg-card p-5">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold">
                <Trophy className="size-5 text-amber-500" />
                Top 10 des plats les plus vendus
              </h3>
              {stats.topPlats.length === 0 ? (
                <p className="rounded-2xl border border-dashed py-10 text-center text-sm text-muted-foreground">
                  Aucune vente de plat enregistrée sur cette période.
                </p>
              ) : (
                <ol className="divide-y rounded-2xl border bg-background">
                  {stats.topPlats.map((plat, idx) => (
                    <li
                      key={plat.nom}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={cn(
                            "grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold",
                            idx < 3
                              ? "bg-primary text-primary-foreground"
                              : "bg-secondary text-muted-foreground",
                          )}
                        >
                          {idx + 1}
                        </span>
                        <span className="truncate font-medium">{plat.nom}</span>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="block font-bold tabular-nums">{plat.quantite} vendus</span>
                        <span className="block text-xs text-muted-foreground tabular-nums">
                          {formatFdj(plat.ca)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>
        </>
      )}

      {monte
        ? createPortal(
            <div
              id="zone-impression-rapport"
              className="hidden bg-white p-8 text-black print:block"
            >
              <div className="border-b-2 border-black pb-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-neutral-600">
                      Rapport Financier A4
                    </p>
                    <h1 className="text-2xl font-extrabold">{nomResto}</h1>
                    <p className="mt-1 text-sm">{bornes.libelle}</p>
                  </div>
                  <div className="text-right text-xs text-neutral-600">
                    <p>Imprimé le {new Date().toLocaleDateString("fr-FR")}</p>
                    <p>
                      à{" "}
                      {new Date().toLocaleTimeString("fr-FR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-4 gap-3">
                <div className="rounded-lg border border-neutral-300 p-3">
                  <p className="text-[11px] uppercase text-neutral-600">CA encaissé</p>
                  <p className="mt-1 text-lg font-extrabold">{formatFdj(stats.caEncaisse)}</p>
                </div>
                <div className="rounded-lg border border-neutral-300 p-3">
                  <p className="text-[11px] uppercase text-neutral-600">Commandes payées</p>
                  <p className="mt-1 text-lg font-extrabold">{stats.nbCommandesPayees}</p>
                </div>
                <div className="rounded-lg border border-neutral-300 p-3">
                  <p className="text-[11px] uppercase text-neutral-600">Panier moyen</p>
                  <p className="mt-1 text-lg font-extrabold">{formatFdj(stats.panierMoyen)}</p>
                </div>
                <div className="rounded-lg border border-neutral-300 p-3">
                  <p className="text-[11px] uppercase text-neutral-600">Remises accordées</p>
                  <p className="mt-1 text-lg font-extrabold">{formatFdj(stats.totalRemises)}</p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-6">
                <div>
                  <h2 className="mb-2 border-b border-neutral-300 pb-1 text-sm font-bold uppercase">
                    Modes de paiement
                  </h2>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-neutral-200 text-left text-neutral-600">
                        <th className="py-1.5">Mode</th>
                        <th className="py-1.5 text-right">Transactions</th>
                        <th className="py-1.5 text-right">Montant</th>
                      </tr>
                    </thead>
                    <tbody>
                      {MODES_PAIEMENT_ORDRE.map((m) => (
                        <tr key={m} className="border-b border-neutral-100">
                          <td className="py-1.5 font-semibold">{LIBELLE_PAIEMENT[m]}</td>
                          <td className="py-1.5 text-right tabular-nums">
                            {stats.parMode[m].nbTransactions}
                          </td>
                          <td className="py-1.5 text-right font-bold tabular-nums">
                            {formatFdj(stats.parMode[m].montant)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div>
                  <h2 className="mb-2 border-b border-neutral-300 pb-1 text-sm font-bold uppercase">
                    Top 10 plats vendus
                  </h2>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-neutral-200 text-left text-neutral-600">
                        <th className="py-1.5">#</th>
                        <th className="py-1.5">Plat</th>
                        <th className="py-1.5 text-right">Qté</th>
                        <th className="py-1.5 text-right">CA</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.topPlats.map((p, idx) => (
                        <tr key={p.nom} className="border-b border-neutral-100">
                          <td className="py-1">{idx + 1}</td>
                          <td className="py-1 font-medium">{p.nom}</td>
                          <td className="py-1 text-right tabular-nums">{p.quantite}</td>
                          <td className="py-1 text-right tabular-nums">{formatFdj(p.ca)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function KpiCard({
  label,
  valeur,
  icone: Icone,
  accent,
}: {
  label: string;
  valeur: string;
  icone: typeof TrendingUp;
  accent?: string;
}) {
  return (
    <div className="rounded-3xl border bg-card p-4 shadow-sm">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icone className={cn("size-4", accent)} />
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className={cn("mt-2 font-display text-2xl font-extrabold tabular-nums", accent)}>
        {valeur}
      </p>
    </div>
  );
}
