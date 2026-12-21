import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  History,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  basculerStatutEmploye,
  creerEmploye,
  definirPinEmploye,
  listerEquipe,
  listerJournalEquipe,
  modifierRoleEmploye,
  supprimerEmploye,
  type EntreeJournalEquipe,
  type MembreEquipe,
} from "@/lib/employes.functions";
import { ROLES_EQUIPE_ASSIGNABLES, type RoleEquipe } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { heureCourte, ilYA } from "@/lib/menu";
import { cn } from "@/lib/utils";

const LIBELLE_ACTION_JOURNAL: Record<string, string> = {
  employe_cree: "Employé créé",
  employe_invite: "Invitation envoyée",
  employe_supprime: "Employé retiré",
  changement_role: "Changement de rôle",
  pin_configure: "Code PIN modifié",
  connexion_pin: "Connexion PIN",
  compte_active: "Compte activé",
  compte_suspendu: "Compte suspendu",
};

export function GestionEquipe() {
  const { t } = useI18n();
  const chargerEquipeFn = useServerFn(listerEquipe);
  const chargerJournalFn = useServerFn(listerJournalEquipe);
  const creerEmployeFn = useServerFn(creerEmploye);
  const modifierRoleFn = useServerFn(modifierRoleEmploye);
  const definirPinFn = useServerFn(definirPinEmploye);
  const basculerStatutFn = useServerFn(basculerStatutEmploye);
  const supprimerEmployeFn = useServerFn(supprimerEmploye);

  const [membres, setMembres] = useState<MembreEquipe[]>([]);
  const [journal, setJournal] = useState<EntreeJournalEquipe[]>([]);
  const [chargement, setChargement] = useState(true);
  const [rafraichissement, setRafraichissement] = useState(false);

  // Formulaire ajout
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [mdp, setMdp] = useState("");
  const [telephone, setTelephone] = useState("");
  const [role, setRole] = useState<RoleEquipe>("SERVEUR");
  const [pinInitial, setPinInitial] = useState("");
  const [creationEnCours, setCreationEnCours] = useState(false);

  // Modale PIN
  const [ciblePin, setCiblePin] = useState<MembreEquipe | null>(null);
  const [nouveauPin, setNouveauPin] = useState("");
  const [enregistrementPin, setEnregistrementPin] = useState(false);

  // Suivi actions par employé
  const [actionId, setActionId] = useState<string | null>(null);

  const chargerTout = useCallback(
    async (silencieux = false) => {
      if (silencieux) setRafraichissement(true);
      else setChargement(true);
      try {
        const [liste, logs] = await Promise.all([chargerEquipeFn(), chargerJournalFn()]);
        setMembres(liste);
        setJournal(logs);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Impossible de charger l'équipe.");
      } finally {
        setChargement(false);
        setRafraichissement(false);
      }
    },
    [chargerEquipeFn, chargerJournalFn],
  );

  useEffect(() => {
    void chargerTout();
  }, [chargerTout]);

  async function soumettreCreation(e: React.FormEvent) {
    e.preventDefault();
    const pinPropre = pinInitial.replace(/\D/g, "").slice(0, 4);
    if (pinInitial.trim() && pinPropre.length !== 4) {
      toast.error("Le code PIN doit contenir exactement 4 chiffres.");
      return;
    }
    setCreationEnCours(true);
    try {
      const res = await creerEmployeFn({
        data: {
          nom_complet: nom.trim(),
          email: email.trim(),
          mot_de_passe: mdp,
          role,
          telephone: telephone.trim(),
          pin: pinPropre,
        },
      });
      if (res.avertissement_pin) {
        toast.warning(
          `Employé créé, mais le PIN n'a pas pu être défini : ${res.avertissement_pin}`,
        );
      } else {
        toast.success(`Accès créé pour ${nom.trim()}`);
      }
      setNom("");
      setEmail("");
      setMdp("");
      setTelephone("");
      setRole("SERVEUR");
      setPinInitial("");
      await chargerTout(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Création impossible.");
    } finally {
      setCreationEnCours(false);
    }
  }

  async function changerRole(membre: MembreEquipe, nouveauRole: RoleEquipe) {
    if (membre.role === nouveauRole) return;
    setActionId(membre.user_id);
    try {
      await modifierRoleFn({ data: { user_id: membre.user_id, role: nouveauRole } });
      setMembres((prev) =>
        prev.map((m) => (m.user_id === membre.user_id ? { ...m, role: nouveauRole } : m)),
      );
      toast.success(`Rôle mis à jour : ${t.equipe.roles[nouveauRole]}`);
      void chargerJournalFn()
        .then(setJournal)
        .catch(() => {});
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Modification impossible.");
    } finally {
      setActionId(null);
    }
  }

  async function basculerStatut(membre: MembreEquipe) {
    const cibleActif = !(membre.actif && membre.approuve_par_gerant);
    setActionId(membre.user_id);
    try {
      await basculerStatutFn({ data: { user_id: membre.user_id, actif: cibleActif } });
      setMembres((prev) =>
        prev.map((m) =>
          m.user_id === membre.user_id
            ? { ...m, actif: cibleActif, approuve_par_gerant: cibleActif }
            : m,
        ),
      );
      toast.success(
        cibleActif
          ? `${membre.nom_complet} est de nouveau actif.`
          : `${membre.nom_complet} a été suspendu.`,
      );
      void chargerJournalFn()
        .then(setJournal)
        .catch(() => {});
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Impossible de modifier le statut.");
    } finally {
      setActionId(null);
    }
  }

  async function sauvegarderPin(e: React.FormEvent) {
    e.preventDefault();
    if (!ciblePin) return;
    const pinPropre = nouveauPin.replace(/\D/g, "");
    if (!/^\d{4}$/.test(pinPropre)) {
      toast.error("Saisissez exactement 4 chiffres.");
      return;
    }
    setEnregistrementPin(true);
    try {
      await definirPinFn({ data: { user_id: ciblePin.user_id, pin: pinPropre } });
      setMembres((prev) =>
        prev.map((m) => (m.user_id === ciblePin.user_id ? { ...m, pin_configure: true } : m)),
      );
      toast.success(`Code PIN enregistré pour ${ciblePin.nom_complet}.`);
      setCiblePin(null);
      setNouveauPin("");
      void chargerJournalFn()
        .then(setJournal)
        .catch(() => {});
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Impossible d'enregistrer le PIN.");
    } finally {
      setEnregistrementPin(false);
    }
  }

  async function retirerMembre(membre: MembreEquipe) {
    setActionId(membre.user_id);
    try {
      await supprimerEmployeFn({ data: { user_id: membre.user_id } });
      setMembres((prev) => prev.filter((m) => m.user_id !== membre.user_id));
      toast.success(`${membre.nom_complet} a été retiré de l'équipe.`);
      void chargerJournalFn()
        .then(setJournal)
        .catch(() => {});
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Suppression impossible.");
    } finally {
      setActionId(null);
    }
  }

  const totalActifs = membres.filter((m) => m.actif && m.approuve_par_gerant).length;
  const totalSuspendus = membres.length - totalActifs;
  const totalPins = membres.filter((m) => m.pin_configure).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">{t.equipe.heading}</h2>
          <p className="text-sm text-muted-foreground">{t.equipe.subheading}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 gap-1.5 rounded-full"
          disabled={rafraichissement || chargement}
          onClick={() => void chargerTout(true)}
        >
          <RefreshCw className={cn("size-3.5", rafraichissement && "animate-spin")} />
          {t.common.refresh}
        </Button>
      </div>

      {/* Statistiques rapides */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">{t.equipe.totalMembers}</p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">{membres.length}</p>
        </div>
        <div className="rounded-2xl border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">{t.equipe.activeCount}</p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
            {totalActifs}
          </p>
        </div>
        <div className="rounded-2xl border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">{t.equipe.suspendedCount}</p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-destructive">
            {totalSuspendus}
          </p>
        </div>
        <div className="rounded-2xl border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">{t.equipe.pinCount}</p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-primary">
            {totalPins}
          </p>
        </div>
      </div>

      {/* Formulaire Ajouter un employé */}
      <form
        onSubmit={soumettreCreation}
        className="space-y-4 rounded-3xl border bg-card p-5 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <div className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary">
            <UserPlus className="size-4" aria-hidden="true" />
          </div>
          <h3 className="font-display text-lg font-bold">{t.equipe.addMember}</h3>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="eq-nom">{t.equipe.fullName} *</Label>
            <Input
              id="eq-nom"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              required
              minLength={2}
              placeholder="Ex. Ahmed Hassan"
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="eq-email">{t.equipe.email} *</Label>
            <Input
              id="eq-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="ahmed@monrestaurant.dj"
              autoComplete="off"
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="eq-mdp">{t.equipe.password} *</Label>
            <Input
              id="eq-mdp"
              type="password"
              value={mdp}
              onChange={(e) => setMdp(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="••••••••"
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="eq-role">{t.equipe.role} *</Label>
            <select
              id="eq-role"
              value={role}
              onChange={(e) => setRole(e.target.value as RoleEquipe)}
              className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {ROLES_EQUIPE_ASSIGNABLES.map((r) => (
                <option key={r} value={r}>
                  {t.equipe.roles[r]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="eq-tel">{t.equipe.phoneOptional}</Label>
            <Input
              id="eq-tel"
              inputMode="tel"
              value={telephone}
              onChange={(e) => setTelephone(e.target.value)}
              placeholder="77 12 34 56"
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="eq-pin">{t.equipe.pinOptional}</Label>
            <Input
              id="eq-pin"
              inputMode="numeric"
              maxLength={4}
              value={pinInitial}
              onChange={(e) => setPinInitial(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="1234"
              className="h-11 rounded-xl font-mono tracking-widest"
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <Button
            type="submit"
            disabled={creationEnCours}
            className="min-h-[44px] rounded-full px-6"
          >
            {creationEnCours ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                {t.equipe.creatingBtn}
              </>
            ) : (
              <>
                <UserPlus className="size-4" />
                {t.equipe.createBtn}
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Liste des employés */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Users className="size-4 text-primary" aria-hidden="true" />
          <h3 className="font-display text-lg font-bold">
            {t.admin.tabs.equipe} ({membres.length})
          </h3>
        </div>

        {chargement ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : membres.length === 0 ? (
          <p className="rounded-3xl border border-dashed bg-card/60 py-12 text-center text-sm text-muted-foreground">
            {t.equipe.emptyTeam}
          </p>
        ) : (
          <div className="grid gap-3">
            {membres.map((m) => {
              const estActif = m.actif && m.approuve_par_gerant;
              const enAction = actionId === m.user_id;
              return (
                <article
                  key={m.user_id}
                  className={cn(
                    "flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-sm transition-colors sm:flex-row sm:items-center sm:justify-between",
                    !estActif && "border-destructive/35 bg-destructive/5 opacity-90",
                  )}
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-display text-base font-bold text-foreground">
                        {m.nom_complet}
                      </p>
                      <Badge
                        variant={estActif ? "default" : "destructive"}
                        className={cn(
                          "rounded-full text-[11px]",
                          estActif && "bg-emerald-600 text-white hover:bg-emerald-600",
                        )}
                      >
                        {estActif ? t.equipe.statusActive : t.equipe.statusSuspended}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={cn(
                          "gap-1 rounded-full text-[11px]",
                          m.pin_configure
                            ? "border-primary/40 bg-primary/10 text-primary"
                            : "text-muted-foreground",
                        )}
                      >
                        <KeyRound className="size-3" aria-hidden="true" />
                        {m.pin_configure ? t.equipe.pinConfigured : t.equipe.noPin}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 truncate">
                        <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                        {m.email}
                      </span>
                      {m.telephone ? (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="size-3.5 shrink-0" aria-hidden="true" />
                          {m.telephone}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`${t.equipe.role} — ${m.nom_complet}`}
                      value={m.role}
                      disabled={enAction}
                      onChange={(e) => void changerRole(m, e.target.value as RoleEquipe)}
                      className="h-9 rounded-full border border-input bg-background px-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                    >
                      {ROLES_EQUIPE_ASSIGNABLES.map((r) => (
                        <option key={r} value={r}>
                          {t.equipe.roles[r]}
                        </option>
                      ))}
                    </select>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={enAction}
                      onClick={() => {
                        setCiblePin(m);
                        setNouveauPin("");
                      }}
                      className="h-9 rounded-full px-3 text-xs"
                    >
                      <KeyRound className="size-3.5" />
                      {m.pin_configure ? t.equipe.changePin : t.equipe.setPin}
                    </Button>

                    <Button
                      type="button"
                      variant={estActif ? "outline" : "default"}
                      size="sm"
                      disabled={enAction}
                      onClick={() => void basculerStatut(m)}
                      className={cn(
                        "h-9 rounded-full px-3 text-xs",
                        estActif &&
                          "border-destructive/40 text-destructive hover:bg-destructive/10",
                      )}
                    >
                      {estActif ? (
                        <>
                          <UserX className="size-3.5" />
                          {t.equipe.suspend}
                        </>
                      ) : (
                        <>
                          <UserCheck className="size-3.5" />
                          {t.equipe.activate}
                        </>
                      )}
                    </Button>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={enAction}
                          aria-label={`${t.equipe.removeMember} ${m.nom_complet}`}
                          className="size-9 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Retirer {m.nom_complet} ?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Cet accès sera définitivement supprimé. Pour une pause temporaire,
                            utilisez plutôt « {t.equipe.suspend} ».
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Annuler</AlertDialogCancel>
                          <AlertDialogAction onClick={() => void retirerMembre(m)}>
                            Confirmer
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Journal d'activité récent */}
      <section className="rounded-3xl border bg-card p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <History className="size-4 text-primary" aria-hidden="true" />
          <h3 className="font-display text-lg font-bold">{t.equipe.activityTitle}</h3>
        </div>
        {journal.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">{t.equipe.activityEmpty}</p>
        ) : (
          <ul className="divide-y">
            {journal.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-primary">
                    <ShieldCheck className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">
                      {LIBELLE_ACTION_JOURNAL[entry.action] ?? entry.action}
                      {entry.nom_employe ? ` · ${entry.nom_employe}` : ""}
                    </p>
                    {entry.details ? (
                      <p className="truncate text-xs text-muted-foreground">{entry.details}</p>
                    ) : null}
                  </div>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {heureCourte(entry.created_at)} · {ilYA(entry.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Modale définir / changer le code PIN */}
      <Dialog open={!!ciblePin} onOpenChange={(open) => !open && setCiblePin(null)}>
        <DialogContent className="rounded-3xl sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">
              {ciblePin?.pin_configure ? t.equipe.changePin : t.equipe.setPin}
            </DialogTitle>
            <DialogDescription>
              {ciblePin ? `${ciblePin.nom_complet} — ${t.equipe.pinDialogDesc}` : ""}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={sauvegarderPin} className="space-y-4">
            <Input
              autoFocus
              type="password"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              value={nouveauPin}
              onChange={(e) => setNouveauPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="••••"
              className="h-14 rounded-2xl text-center font-mono text-2xl tracking-[0.5em]"
              required
            />
            <DialogFooter className="gap-2 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={() => setCiblePin(null)}
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={enregistrementPin || nouveauPin.length !== 4}
                className="rounded-full"
              >
                {enregistrementPin ? <Loader2 className="size-4 animate-spin" /> : null}
                {t.equipe.savePin}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
