import { useEffect, useState } from "react";
import { Delete, KeyRound, Loader2, UserCheck } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type EmployeActif = {
  user_id: string | null;
  nom_complet: string;
  role: string | null;
};

type ModalPinEmployeProps = {
  restaurantId: string | undefined;
  espaceKey: "cuisine" | "serveur" | "caisse";
  nomParDefaut?: string | undefined;
};

function extrairePrenom(nom: string): string {
  return nom.trim().split(/\s+/)[0] || nom;
}

/**
 * Bouton discret "Changer d'employé (PIN)" + pavé numérique 4 chiffres pour tablettes partagées.
 * Appelle uniquement la RPC SQL verifier_pin_employe et n'expose jamais code_pin_hash.
 */
export function ModalPinEmploye({ restaurantId, espaceKey, nomParDefaut }: ModalPinEmployeProps) {
  const { t } = useI18n();
  const cleStockage = `dalbo_employe_actif_${espaceKey}`;

  const [ouvert, setOuvert] = useState(false);
  const [pin, setPin] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [verification, setVerification] = useState(false);
  const [employeActif, setEmployeActif] = useState<EmployeActif | null>(null);

  useEffect(() => {
    try {
      const brut = window.sessionStorage.getItem(cleStockage);
      if (brut) {
        const parsed = JSON.parse(brut) as EmployeActif;
        if (parsed?.nom_complet) setEmployeActif(parsed);
      }
    } catch {
      /* sessionStorage indisponible */
    }
  }, [cleStockage]);

  async function verifierCode(code: string) {
    if (!restaurantId || verification) return;
    setVerification(true);
    setErreur(null);

    try {
      let reponse = await supabase.rpc("verifier_pin_employe", {
        p_restaurant_id: restaurantId,
        p_pin: code,
      });

      // Compatibilité si la fonction SQL déclare (restaurant_id, pin) sans préfixe p_.
      if (
        reponse.error &&
        (reponse.error.code === "PGRST202" ||
          (reponse.error.message ?? "").toLowerCase().includes("could not find the function"))
      ) {
        reponse = (await (
          supabase as unknown as {
            rpc: (
              fn: string,
              args: Record<string, unknown>,
            ) => Promise<{ data: unknown; error: { message?: string; code?: string } | null }>;
          }
        ).rpc("verifier_pin_employe", {
          restaurant_id: restaurantId,
          pin: code,
        })) as typeof reponse;
      }

      if (reponse.error) {
        throw new Error(reponse.error.message || t.equipe.pinInvalid);
      }

      const res = reponse.data as
        | {
            ok?: boolean;
            valide?: boolean;
            actif?: boolean;
            user_id?: string;
            nom_complet?: string;
            prenom?: string;
            role?: string;
            message?: string;
            erreur?: string;
          }
        | Array<{
            user_id?: string;
            nom_complet?: string;
            prenom?: string;
            role?: string;
            actif?: boolean;
          }>
        | null;

      const ligne = Array.isArray(res) ? res[0] : res;
      const nom =
        ligne?.nom_complet ?? (ligne && "prenom" in ligne ? ligne.prenom : undefined) ?? "";

      if (
        !ligne ||
        ("ok" in ligne && ligne.ok === false) ||
        ("valide" in ligne && ligne.valide === false) ||
        ligne.actif === false ||
        !nom.trim()
      ) {
        const msg =
          (ligne && "message" in ligne && ligne.message) ||
          (ligne && "erreur" in ligne && ligne.erreur) ||
          t.equipe.pinInvalid;
        setErreur(String(msg));
        setPin("");
        return;
      }

      const actif: EmployeActif = {
        user_id: ligne.user_id ?? null,
        nom_complet: nom.trim(),
        role: ligne.role ?? null,
      };
      setEmployeActif(actif);
      try {
        window.sessionStorage.setItem(cleStockage, JSON.stringify(actif));
      } catch {
        /* ignore */
      }
      toast.success(`${t.equipe.activeEmployee} : ${extrairePrenom(actif.nom_complet)}`);
      setPin("");
      setOuvert(false);
    } catch (err) {
      setErreur(err instanceof Error ? err.message : t.equipe.pinInvalid);
      setPin("");
    } finally {
      setVerification(false);
    }
  }

  function ajouterChiffre(chiffre: string) {
    if (verification || pin.length >= 4) return;
    setErreur(null);
    const suivant = `${pin}${chiffre}`;
    setPin(suivant);
    if (suivant.length === 4) {
      void verifierCode(suivant);
    }
  }

  function effacerDernier() {
    if (verification) return;
    setErreur(null);
    setPin((prev) => prev.slice(0, -1));
  }

  const nomAffiche = employeActif?.nom_complet ?? nomParDefaut;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {nomAffiche ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground">
            <UserCheck className="size-3.5 text-primary" aria-hidden="true" />
            <span className="hidden text-muted-foreground sm:inline">
              {t.equipe.activeEmployee} :
            </span>
            <span className="font-bold">{extrairePrenom(nomAffiche)}</span>
          </span>
        ) : null}

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!restaurantId}
          onClick={() => {
            setPin("");
            setErreur(null);
            setOuvert(true);
          }}
          className="h-9 gap-1.5 rounded-full px-3 text-xs font-semibold active:scale-[0.98]"
        >
          <KeyRound className="size-3.5 text-primary" aria-hidden="true" />
          <span className="hidden sm:inline">{t.equipe.switchEmployeeBtn}</span>
          <span className="sm:hidden">PIN</span>
        </Button>
      </div>

      <Dialog open={ouvert} onOpenChange={setOuvert}>
        <DialogContent className="rounded-3xl sm:max-w-xs">
          <DialogHeader className="text-center sm:text-center">
            <DialogTitle className="font-display text-xl font-extrabold">
              {t.equipe.pinDialogTitle}
            </DialogTitle>
            <DialogDescription>{t.equipe.pinDialogDesc}</DialogDescription>
          </DialogHeader>

          {/* Indicateur 4 chiffres */}
          <div className="flex items-center justify-center gap-3 py-2" aria-live="polite">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={cn(
                  "size-4 rounded-full border-2 transition-all duration-150",
                  i < pin.length
                    ? "scale-110 border-primary bg-primary"
                    : "border-muted-foreground/40 bg-transparent",
                )}
              />
            ))}
          </div>

          {verification ? (
            <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Vérification…
            </p>
          ) : erreur ? (
            <p
              role="alert"
              className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-center text-xs font-semibold text-destructive"
            >
              {erreur}
            </p>
          ) : (
            <div className="h-5" />
          )}

          {/* Pavé numérique tactile */}
          <div className="grid grid-cols-3 gap-2.5">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((chiffre) => (
              <button
                key={chiffre}
                type="button"
                disabled={verification}
                onClick={() => ajouterChiffre(chiffre)}
                className="min-h-[56px] rounded-2xl border bg-secondary text-xl font-bold tabular-nums text-foreground transition-all duration-150 hover:bg-accent active:scale-95 disabled:opacity-50"
              >
                {chiffre}
              </button>
            ))}
            <button
              type="button"
              disabled={verification || pin.length === 0}
              onClick={() => {
                setErreur(null);
                setPin("");
              }}
              className="min-h-[56px] rounded-2xl border bg-card text-xs font-semibold text-muted-foreground transition-all hover:bg-secondary active:scale-95 disabled:opacity-40"
            >
              {t.equipe.pinClear}
            </button>
            <button
              type="button"
              disabled={verification}
              onClick={() => ajouterChiffre("0")}
              className="min-h-[56px] rounded-2xl border bg-secondary text-xl font-bold tabular-nums text-foreground transition-all duration-150 hover:bg-accent active:scale-95 disabled:opacity-50"
            >
              0
            </button>
            <button
              type="button"
              disabled={verification || pin.length === 0}
              onClick={effacerDernier}
              aria-label="Effacer le dernier chiffre"
              className="inline-flex min-h-[56px] items-center justify-center rounded-2xl border bg-card text-foreground transition-all hover:bg-secondary active:scale-95 disabled:opacity-40"
            >
              <Delete className="size-5" aria-hidden="true" />
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
