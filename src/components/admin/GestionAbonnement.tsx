import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  MessageCircle,
  Sparkles,
  XCircle,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  calculerMontantAbonnement,
  construireLienWhatsAppAbonnement,
  formaterDateExpiration,
  LIBELLE_ABONNEMENT,
  LIBELLE_CYCLE,
  LIBELLE_FORFAIT,
  LIBELLE_STATUT_DEMANDE,
  NUMERO_PAIEMENT_DALBO_QR,
  TARIFS_FORFAITS,
  WHATSAPP_DALBO_QR_AFFICHE,
  type CycleAbonnement,
  type ForfaitPayant,
} from "@/lib/abonnement";
import { formatFdj, LIBELLE_PAIEMENT, MODES_PAIEMENT_ORDRE, type ModePaiement } from "@/lib/menu";
import { useEspace } from "@/lib/use-espace";
import { useI18n } from "@/lib/i18n";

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

type RestoAbonnement = {
  id: string;
  nom: string;
  slug: string;
  statut_abonnement: string;
  forfait: string;
  cycle_abonnement: string | null;
  abonnement_expire_le: string | null;
};

export function GestionAbonnement() {
  const espace = useEspace();
  const { t: i18n } = useI18n();
  const [resto, setResto] = useState<RestoAbonnement | null>(null);
  const [demandes, setDemandes] = useState<DemandeAbonnement[]>([]);
  const [chargement, setChargement] = useState(true);

  const [forfait, setForfait] = useState<ForfaitPayant>("pro");
  const [cycle, setCycle] = useState<CycleAbonnement>("mensuel");
  const [modePaiement, setModePaiement] = useState<ModePaiement>("dmoney");
  const [reference, setReference] = useState("");
  const [telephone, setTelephone] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [copie, setCopie] = useState(false);
  const [lienWhatsAppPret, setLienWhatsAppPret] = useState<{
    url: string;
    resume: string;
  } | null>(null);

  const montant = calculerMontantAbonnement(forfait, cycle);
  const estEspeces = modePaiement === "especes";

  const charger = useCallback(async () => {
    if (!espace?.restaurant?.id) return;
    setChargement(true);
    const [rRes, dRes] = await Promise.all([
      supabase
        .from("restaurants")
        .select("id, nom, slug, statut_abonnement, forfait, cycle_abonnement, abonnement_expire_le")
        .eq("id", espace.restaurant.id)
        .maybeSingle(),
      supabase
        .from("demandes_abonnement")
        .select("*")
        .eq("restaurant_id", espace.restaurant.id)
        .order("created_at", { ascending: false })
        .limit(30),
    ]);
    if (rRes.data) {
      setResto(rRes.data as RestoAbonnement);
      if (rRes.data.forfait === "essentiel" || rRes.data.forfait === "pro") {
        setForfait(rRes.data.forfait);
      }
      if (rRes.data.cycle_abonnement === "mensuel" || rRes.data.cycle_abonnement === "annuel") {
        setCycle(rRes.data.cycle_abonnement);
      }
    }
    if (!dRes.error && dRes.data) {
      setDemandes(dRes.data as DemandeAbonnement[]);
    }
    setChargement(false);
  }, [espace?.restaurant?.id]);

  useEffect(() => {
    void charger();
  }, [charger]);

  async function copierNumero() {
    const valeur = NUMERO_PAIEMENT_DALBO_QR.replace(/\s+/g, "");
    try {
      await navigator.clipboard.writeText(valeur);
      setCopie(true);
      toast.success(`Numéro copié : ${NUMERO_PAIEMENT_DALBO_QR}`);
      window.setTimeout(() => setCopie(false), 2000);
    } catch {
      toast.error("Impossible de copier automatiquement.");
    }
  }

  async function soumettreDemande(e: React.FormEvent) {
    e.preventDefault();
    if (!resto || !espace) return;

    const refPropre = reference.trim();
    const telPropre = telephone.trim();

    if (!estEspeces && !refPropre) {
      toast.error(
        `Saisissez le code/référence de votre paiement ${LIBELLE_PAIEMENT[modePaiement]}.`,
      );
      return;
    }

    setEnvoi(true);
    try {
      const { data, error } = await supabase
        .from("demandes_abonnement")
        .insert({
          restaurant_id: resto.id,
          forfait,
          cycle,
          montant_fdj: montant,
          mode_paiement: modePaiement,
          reference_paiement: refPropre || null,
          telephone_paiement: telPropre || null,
          statut: "en_attente",
          created_by: espace.user_id,
        })
        .select("*")
        .single();

      if (error) {
        toast.error(error.message || "Impossible d'enregistrer la demande.");
        return;
      }

      const libelleMode = LIBELLE_PAIEMENT[modePaiement];
      const waUrl = construireLienWhatsAppAbonnement({
        restaurantNom: resto.nom,
        restaurantSlug: resto.slug,
        forfait,
        cycle,
        montantFdj: montant,
        modePaiementLibelle: libelleMode,
        referencePaiement: refPropre || null,
        telephonePaiement: telPropre || null,
      });

      setLienWhatsAppPret({
        url: waUrl,
        resume: `${LIBELLE_FORFAIT[forfait]} · ${LIBELLE_CYCLE[cycle]} · ${formatFdj(montant)} (${libelleMode})`,
      });
      if (data) {
        setDemandes((prev) => [data as DemandeAbonnement, ...prev]);
      }
      setReference("");
      toast.success("Demande enregistrée ! Envoyez maintenant votre reçu sur WhatsApp.");
    } finally {
      setEnvoi(false);
    }
  }

  if (chargement) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full rounded-3xl" />
        <Skeleton className="h-96 w-full rounded-3xl" />
      </div>
    );
  }

  if (!resto) {
    return (
      <div className="rounded-3xl border bg-card p-6 text-center text-sm text-muted-foreground">
        Aucun restaurant associé à ce compte.
      </div>
    );
  }

  const statut = resto.statut_abonnement;
  const variantStatut =
    statut === "actif" ? "default" : statut === "essai" ? "secondary" : "destructive";

  return (
    <div className="space-y-6">
      {/* Statut actuel */}
      <section className="rounded-3xl border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {i18n.abonnement.currentTitle}
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold">
              {LIBELLE_FORFAIT[resto.forfait] ?? resto.forfait}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{resto.nom}</p>
          </div>
          <Badge variant={variantStatut} className="text-xs">
            {LIBELLE_ABONNEMENT[statut] ?? statut}
          </Badge>
        </div>
        <dl className="mt-4 grid gap-3 border-t pt-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-muted-foreground">{i18n.abonnement.plan}</dt>
            <dd className="font-semibold">{LIBELLE_FORFAIT[resto.forfait] ?? resto.forfait}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{i18n.abonnement.cycle}</dt>
            <dd className="font-semibold">
              {resto.cycle_abonnement
                ? (LIBELLE_CYCLE[resto.cycle_abonnement] ?? resto.cycle_abonnement)
                : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{i18n.abonnement.expiry}</dt>
            <dd className="font-semibold">{formaterDateExpiration(resto.abonnement_expire_le)}</dd>
          </div>
        </dl>
      </section>

      {/* Confirmation WhatsApp immédiate après soumission */}
      {lienWhatsAppPret ? (
        <section className="rounded-3xl border-2 border-emerald-500/50 bg-emerald-500/10 p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-emerald-600" />
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <h3 className="font-display text-lg font-bold text-foreground">
                  {i18n.abonnement.successTitle}
                </h3>
                <p className="text-sm text-muted-foreground">{lienWhatsAppPret.resume}</p>
              </div>
              <a
                href={lienWhatsAppPret.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#16A34A] px-5 py-3.5 text-base font-bold text-white shadow-md transition-all duration-200 hover:bg-[#15803D] active:scale-[0.98] sm:w-auto"
              >
                <MessageCircle className="size-5" />
                {i18n.abonnement.whatsappBtn} <span dir="ltr">({NUMERO_PAIEMENT_DALBO_QR})</span>
              </a>
            </div>
          </div>
        </section>
      ) : null}

      {/* Formulaire de souscription / renouvellement */}
      <form onSubmit={soumettreDemande} className="space-y-6 rounded-3xl border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold">{i18n.abonnement.subscribeTitle}</h3>
            <p className="text-xs text-muted-foreground">
              {i18n.abonnement.subscribeSubtitle}{" "}
              <span dir="ltr">({WHATSAPP_DALBO_QR_AFFICHE})</span>.
            </p>
          </div>
          <div
            role="group"
            aria-label={i18n.abonnement.cycle}
            className="inline-flex items-center rounded-full border bg-muted p-1"
          >
            <button
              type="button"
              onClick={() => setCycle("mensuel")}
              className={cn(
                "min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200",
                cycle === "mensuel"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {i18n.common.monthly}
            </button>
            <button
              type="button"
              onClick={() => setCycle("annuel")}
              className={cn(
                "inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200",
                cycle === "annuel"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {i18n.common.annual}
              <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                {i18n.common.twoMonthsFree}
              </span>
            </button>
          </div>
        </div>

        {/* Sélection du forfait */}
        <div className="grid gap-3 md:grid-cols-2">
          {(["essentiel", "pro"] as const).map((id) => {
            const t = TARIFS_FORFAITS[id];
            const actif = forfait === id;
            const prix = cycle === "annuel" ? t.prixAnnuel : t.prixMensuel;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setForfait(id)}
                className={cn(
                  "flex flex-col rounded-2xl border p-4 text-left transition-all",
                  actif
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                    : "bg-background hover:bg-secondary/50",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-bold">{t.nom}</span>
                  {t.recommande ? (
                    <Badge variant={actif ? "default" : "secondary"} className="gap-1 text-[10px]">
                      <Sparkles className="size-3" /> Populaire
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{t.sousTitre}</p>
                <p className="mt-3 font-display text-2xl font-extrabold">
                  {formatFdj(prix)}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    / {cycle === "annuel" ? "an" : "mois"}
                  </span>
                </p>
                {cycle === "annuel" ? (
                  <p className="mt-1.5 inline-block w-fit rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    {t.badgeAnnuel}
                  </p>
                ) : null}
                <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
                  {t.points.slice(0, 4).map((p) => (
                    <li key={p} className="flex gap-1.5">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        {/* Mode de paiement */}
        <div className="space-y-2">
          <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {i18n.abonnement.paymentModeLabel}
          </Label>
          <div className="flex flex-wrap gap-2">
            {MODES_PAIEMENT_ORDRE.map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setModePaiement(mode)}
                className={cn(
                  "min-h-[40px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-[0.98]",
                  modePaiement === mode
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "bg-background hover:bg-secondary",
                )}
              >
                {LIBELLE_PAIEMENT[mode]}
              </button>
            ))}
          </div>
        </div>

        {/* Numéro officiel à payer */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed bg-secondary/50 p-4">
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-muted-foreground">
              {estEspeces
                ? i18n.abonnement.cashNumberLabel
                : `${i18n.abonnement.officialNumberLabel} (${LIBELLE_PAIEMENT[modePaiement]})`}
            </p>
            <p className="font-mono text-2xl font-extrabold tracking-wider" dir="ltr">
              {NUMERO_PAIEMENT_DALBO_QR}
            </p>
            <p className="text-xs text-muted-foreground">
              {i18n.abonnement.exactAmount} :{" "}
              <strong className="text-foreground">{formatFdj(montant)}</strong> (
              {LIBELLE_FORFAIT[forfait]} · {LIBELLE_CYCLE[cycle]})
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-[40px]"
            onClick={() => void copierNumero()}
          >
            {copie ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
            {copie ? i18n.common.copied : i18n.common.copy}
          </Button>
        </div>

        {/* Référence & téléphone */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="sub-ref">
              {i18n.abonnement.txRefLabel}{" "}
              {!estEspeces ? (
                <span className="text-destructive">*</span>
              ) : (
                `(${i18n.common.optional})`
              )}
            </Label>
            <Input
              id="sub-ref"
              className="h-11"
              placeholder={estEspeces ? "Reçu papier" : "TXN84920123"}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sub-tel">{i18n.abonnement.payerPhoneLabel}</Label>
            <Input
              id="sub-tel"
              className="h-11"
              type="tel"
              dir="ltr"
              placeholder="77 12 34 56"
              value={telephone}
              onChange={(e) => setTelephone(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <div className="flex items-center gap-2 text-sm">
            <CreditCard className="size-4 text-primary" />
            <span className="text-muted-foreground">{i18n.common.total} :</span>
            <span className="font-display text-xl font-extrabold tabular-nums">
              {formatFdj(montant)}
            </span>
          </div>
          <Button
            type="submit"
            size="lg"
            className="min-h-[48px] w-full rounded-2xl transition-all duration-200 active:scale-[0.98] sm:w-auto"
            disabled={envoi}
          >
            <MessageCircle className="size-4" />
            {envoi ? i18n.abonnement.submitting : i18n.abonnement.submitBtn}
          </Button>
        </div>
      </form>

      {/* Historique des demandes */}
      <section className="space-y-3 rounded-3xl border bg-card p-5 shadow-sm">
        <h3 className="font-display text-lg font-bold">{i18n.abonnement.historyTitle}</h3>
        {demandes.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            {i18n.abonnement.noHistory}
          </p>
        ) : (
          <div className="space-y-3">
            {demandes.map((d) => {
              const modeLibelle =
                LIBELLE_PAIEMENT[d.mode_paiement as ModePaiement] ?? d.mode_paiement;
              const waUrl = construireLienWhatsAppAbonnement({
                restaurantNom: resto.nom,
                restaurantSlug: resto.slug,
                forfait: d.forfait === "essentiel" ? "essentiel" : "pro",
                cycle: d.cycle === "annuel" ? "annuel" : "mensuel",
                montantFdj: d.montant_fdj,
                modePaiementLibelle: modeLibelle,
                referencePaiement: d.reference_paiement,
                telephonePaiement: d.telephone_paiement,
              });
              return (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-background p-4"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">
                        {LIBELLE_FORFAIT[d.forfait] ?? d.forfait} ·{" "}
                        {LIBELLE_CYCLE[d.cycle] ?? d.cycle}
                      </span>
                      <Badge
                        variant={
                          d.statut === "validee"
                            ? "default"
                            : d.statut === "refusee"
                              ? "destructive"
                              : "secondary"
                        }
                        className="gap-1 text-[11px]"
                      >
                        {d.statut === "validee" ? (
                          <CheckCircle2 className="size-3" />
                        ) : d.statut === "refusee" ? (
                          <XCircle className="size-3" />
                        ) : (
                          <Clock className="size-3" />
                        )}
                        {LIBELLE_STATUT_DEMANDE[d.statut] ?? d.statut}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatFdj(d.montant_fdj)} · {modeLibelle}
                      {d.reference_paiement ? ` · Réf: ${d.reference_paiement}` : ""}
                      {d.telephone_paiement ? ` · Tél: ${d.telephone_paiement}` : ""} ·{" "}
                      {new Date(d.created_at).toLocaleDateString("fr-FR")}
                    </p>
                    {d.note_admin ? (
                      <p className="text-xs text-muted-foreground italic">Note : {d.note_admin}</p>
                    ) : null}
                  </div>
                  {d.statut === "en_attente" ? (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#16A34A] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#15803D]"
                    >
                      <MessageCircle className="size-3.5" /> {i18n.abonnement.resendWhatsapp}
                    </a>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
