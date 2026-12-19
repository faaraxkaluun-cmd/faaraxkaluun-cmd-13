import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageCircle,
  Plus,
  Store,
  XCircle,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatFdj, LIBELLE_PAIEMENT, type ModePaiement } from "@/lib/menu";
import {
  construireLienWhatsAppContact,
  formaterDateExpiration,
  LIBELLE_ABONNEMENT,
  LIBELLE_CYCLE,
  LIBELLE_FORFAIT,
  LIBELLE_STATUT_DEMANDE,
  STATUTS_ABONNEMENT,
  slugifier,
} from "@/lib/abonnement";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/plateforme")({
  head: () => ({
    meta: [
      { title: "Plateforme — Dalbo QR" },
      { name: "description", content: "Tableau de bord global des restaurants abonnés." },
      { property: "og:title", content: "Plateforme — Dalbo QR" },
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
  forfait: string;
  cycle_abonnement: string | null;
  abonnement_expire_le: string | null;
  boutique_active: boolean;
  created_at: string;
};

type DemandeAbonnement = {
  id: string;
  restaurant_id: string;
  forfait: string;
  cycle: string;
  montant_fdj: number;
  mode_paiement: string;
  reference_paiement: string | null;
  telephone_paiement: string | null;
  statut: string;
  note_admin: string | null;
  created_at: string;
  traite_at: string | null;
};

function Plateforme() {
  const { t } = useI18n();
  const [restos, setRestos] = useState<Resto[]>([]);
  const [demandes, setDemandes] = useState<DemandeAbonnement[]>([]);
  const [stats, setStats] = useState<Record<string, { n: number; ca: number }>>({});
  const [employes, setEmployes] = useState<Record<string, number>>({});
  const [nom, setNom] = useState("");
  const [tel, setTel] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [traitementId, setTraitementId] = useState<string | null>(null);

  async function charger() {
    const [r, c, p, d] = await Promise.all([
      supabase
        .from("restaurants")
        .select(
          "id, nom, slug, telephone, adresse, statut_abonnement, forfait, cycle_abonnement, abonnement_expire_le, boutique_active, created_at",
        )
        .order("created_at", { ascending: false }),
      supabase.from("commandes").select("restaurant_id, total_fdj, statut"),
      supabase.from("profiles").select("restaurant_id"),
      supabase
        .from("demandes_abonnement")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);
    setRestos((r.data as Resto[]) ?? []);
    if (!d.error && d.data) {
      setDemandes(d.data as DemandeAbonnement[]);
    }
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

  const restosParId = useMemo(() => {
    const map = new Map<string, Resto>();
    for (const r of restos) map.set(r.id, r);
    return map;
  }, [restos]);

  const demandesEnAttente = useMemo(
    () => demandes.filter((d) => d.statut === "en_attente"),
    [demandes],
  );
  const demandesTraitees = useMemo(
    () => demandes.filter((d) => d.statut !== "en_attente").slice(0, 10),
    [demandes],
  );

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
    toast.success(`Abonnement : ${LIBELLE_ABONNEMENT[statut] ?? statut}`);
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

  async function traiterDemande(demande: DemandeAbonnement, decision: "validee" | "refusee") {
    setTraitementId(demande.id);
    try {
      const note = notes[demande.id]?.trim() || null;
      const { error } = await supabase.rpc("valider_demande_abonnement", {
        p_demande_id: demande.id,
        p_decision: decision,
        p_note: note,
      });
      if (error) {
        toast.error(error.message || "Action impossible.");
        return;
      }
      toast.success(
        decision === "validee"
          ? `Abonnement validé (${demande.cycle === "annuel" ? "+1 an" : "+30 jours"}).`
          : "Demande refusée.",
      );
      setNotes((prev) => {
        const copie = { ...prev };
        delete copie[demande.id];
        return copie;
      });
      await charger();
    } finally {
      setTraitementId(null);
    }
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
        <h1 className="font-display text-3xl font-extrabold">{t.plateforme.heading}</h1>
        <p className="text-sm text-muted-foreground">{t.plateforme.subheading}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          [t.plateforme.restaurants, restos.length],
          [t.plateforme.activeSubs, totaux.actifs],
          [t.plateforme.inTrial, totaux.essai],
          [t.plateforme.pendingDemands, demandesEnAttente.length],
          [t.plateforme.processedVolume, formatFdj(totaux.ca)],
        ].map(([l, v]) => (
          <div key={String(l)} className="rounded-3xl border bg-card p-4 shadow-sm sm:p-5">
            <p className="text-xs font-medium text-muted-foreground">{l}</p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums sm:text-3xl">
              {v}
            </p>
          </div>
        ))}
      </div>

      {/* Section demandes d'abonnement en attente */}
      <section className="space-y-3 rounded-3xl border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold">{t.plateforme.pendingSectionTitle}</h2>
            <p className="text-xs text-muted-foreground">{t.plateforme.pendingSectionDesc}</p>
          </div>
          <Badge variant={demandesEnAttente.length > 0 ? "default" : "secondary"}>
            {demandesEnAttente.length}
          </Badge>
        </div>

        {demandesEnAttente.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            {t.plateforme.noPendingDemands}
          </p>
        ) : (
          <div className="space-y-3">
            {demandesEnAttente.map((d) => {
              const resto = restosParId.get(d.restaurant_id);
              const modeLibelle =
                LIBELLE_PAIEMENT[d.mode_paiement as ModePaiement] ?? d.mode_paiement;
              const telContact = d.telephone_paiement || resto?.telephone;
              const waContact = construireLienWhatsAppContact(
                telContact,
                `Bonjour ${resto?.nom ?? ""}, concernant votre demande d'abonnement Dalbo QR (${LIBELLE_FORFAIT[d.forfait] ?? d.forfait} ${LIBELLE_CYCLE[d.cycle] ?? d.cycle} - ${formatFdj(d.montant_fdj)}) :`,
              );
              const dureeLabel = d.cycle === "annuel" ? "+1 an" : "+30 j";
              const enCours = traitementId === d.id;

              return (
                <div
                  key={d.id}
                  className="space-y-3 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-base font-bold">
                          {resto?.nom ?? "Restaurant"}
                        </span>
                        {resto ? (
                          <span className="text-xs text-muted-foreground">/r/{resto.slug}</span>
                        ) : null}
                        <Badge variant="secondary" className="gap-1 text-[11px]">
                          <Clock className="size-3" /> {LIBELLE_FORFAIT[d.forfait] ?? d.forfait} ·{" "}
                          {LIBELLE_CYCLE[d.cycle] ?? d.cycle}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        <strong className="text-foreground">{formatFdj(d.montant_fdj)}</strong> ·{" "}
                        {modeLibelle} · Réf :{" "}
                        <span className="font-mono font-semibold text-foreground">
                          {d.reference_paiement ?? "—"}
                        </span>{" "}
                        · Tél : {telContact ?? "—"} · Demandé le{" "}
                        {new Date(d.created_at).toLocaleDateString("fr-FR")}
                      </p>
                    </div>
                    {waContact ? (
                      <a
                        href={waContact}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#16A34A] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#15803D]"
                      >
                        <MessageCircle className="size-3.5" /> {t.plateforme.whatsappManager}
                      </a>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      className="h-10 max-w-xs bg-background text-xs"
                      placeholder={t.plateforme.notePlaceholder}
                      value={notes[d.id] ?? ""}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [d.id]: e.target.value }))}
                    />
                    <Button
                      size="sm"
                      className="min-h-[40px] active:scale-[0.98]"
                      disabled={enCours}
                      onClick={() => void traiterDemande(d, "validee")}
                    >
                      <CheckCircle2 className="size-4" /> {t.plateforme.validateLabel} ({dureeLabel}
                      )
                    </Button>
                    <Button
                      size="sm"
                      className="min-h-[40px] active:scale-[0.98]"
                      variant="destructive"
                      disabled={enCours}
                      onClick={() => void traiterDemande(d, "refusee")}
                    >
                      <XCircle className="size-4" /> {t.plateforme.refuseLabel}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {demandesTraitees.length > 0 ? (
          <details className="pt-2">
            <summary className="cursor-pointer text-xs font-semibold text-muted-foreground hover:text-foreground">
              {t.plateforme.recentHistory} ({demandesTraitees.length})
            </summary>
            <div className="mt-3 space-y-2">
              {demandesTraitees.map((d) => {
                const resto = restosParId.get(d.restaurant_id);
                const modeLibelle =
                  LIBELLE_PAIEMENT[d.mode_paiement as ModePaiement] ?? d.mode_paiement;
                return (
                  <div
                    key={d.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-background px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold">{resto?.nom ?? "Restaurant"}</span> ·{" "}
                      {LIBELLE_FORFAIT[d.forfait] ?? d.forfait} ({LIBELLE_CYCLE[d.cycle] ?? d.cycle}
                      ) · {formatFdj(d.montant_fdj)} · {modeLibelle}
                      {d.reference_paiement ? ` · Réf: ${d.reference_paiement}` : ""}
                      {d.note_admin ? <span className="italic"> — {d.note_admin}</span> : null}
                    </div>
                    <Badge variant={d.statut === "validee" ? "default" : "destructive"}>
                      {LIBELLE_STATUT_DEMANDE[d.statut] ?? d.statut}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </details>
        ) : null}
      </section>

      <form
        onSubmit={creer}
        className="flex flex-wrap gap-2 rounded-3xl border bg-card p-4 shadow-sm"
      >
        <Input
          className="h-11 max-w-xs"
          placeholder={t.plateforme.addRestoPlaceholder}
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          required
        />
        <Input
          className="h-11 max-w-[12rem]"
          placeholder={t.plateforme.phonePlaceholder}
          dir="ltr"
          value={tel}
          onChange={(e) => setTel(e.target.value)}
        />
        <Button type="submit" className="min-h-[44px] active:scale-[0.98]">
          <Plus className="size-4" /> {t.plateforme.addBtn}
        </Button>
      </form>

      <div className="space-y-3">
        {restos.map((r) => (
          <div
            key={r.id}
            className="flex flex-wrap items-center gap-4 rounded-3xl border bg-card p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-5"
          >
            <Store className="size-5 shrink-0 text-primary" />
            <div className="min-w-48 flex-1">
              <p className="font-semibold">{r.nom}</p>
              <p className="text-xs text-muted-foreground">
                <span dir="ltr">/r/{r.slug}</span> · <span dir="ltr">{r.telephone ?? "—"}</span> ·{" "}
                {new Date(r.created_at).toLocaleDateString("fr-FR")}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t.plateforme.planLabel} :{" "}
                <strong className="text-foreground">
                  {LIBELLE_FORFAIT[r.forfait] ?? r.forfait}
                </strong>
                {r.cycle_abonnement
                  ? ` (${LIBELLE_CYCLE[r.cycle_abonnement] ?? r.cycle_abonnement})`
                  : ""}{" "}
                · {t.plateforme.expiresLabel} :{" "}
                <strong className="text-foreground">
                  {formaterDateExpiration(r.abonnement_expire_le)}
                </strong>
              </p>
            </div>
            <div className="text-xs text-muted-foreground tabular-nums">
              {stats[r.id]?.n ?? 0} {t.plateforme.ordersCount} · {formatFdj(stats[r.id]?.ca ?? 0)} ·{" "}
              {employes[r.id] ?? 0} {t.plateforme.accountsCount}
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
              className="h-10 rounded-md border bg-background px-2 text-sm"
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
              className="min-h-[40px]"
              variant={r.boutique_active ? "outline" : "destructive"}
              onClick={() => void basculerBoutique(r.id, !r.boutique_active)}
            >
              {r.boutique_active ? t.plateforme.shopOnline : t.plateforme.shopDisabled}
            </Button>
            <Button asChild size="sm" variant="outline" className="min-h-[40px]">
              <Link to="/restaurant/$slug" params={{ slug: r.slug }} target="_blank">
                <ExternalLink className="size-3.5" /> {t.plateforme.shopBtn}
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="min-h-[40px]">
              <Link
                to="/r/$slug"
                params={{ slug: r.slug }}
                search={{ table: undefined }}
                target="_blank"
              >
                <ExternalLink className="size-3.5" /> {t.plateforme.menuBtn}
              </Link>
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
