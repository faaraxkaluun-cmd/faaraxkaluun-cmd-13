import { useEffect, useState } from "react";
import { PartyPopper, X } from "lucide-react";
import { useEspace } from "@/lib/use-espace";

/** Message affiché au restaurant lorsque le Super Admin a confirmé son abonnement. */
export function MessageAbonnement() {
  const espace = useEspace();
  const r = espace?.restaurant;
  const cle = r ? `abonnement-confirme-vu-${r.id}` : "";
  const [vu, setVu] = useState(true);
  useEffect(() => {
    if (cle) setVu(window.localStorage.getItem(cle) === "1");
  }, [cle]);
  if (!r || r.statut_abonnement !== "actif" || vu) return null;
  return (
    <div className="mx-auto mt-4 flex max-w-5xl items-start gap-3 rounded-2xl border border-primary/30 bg-primary/10 p-4">
      <PartyPopper className="size-6 shrink-0 text-primary" />
      <div className="flex-1">
        <p className="font-display font-bold">Félicitations, votre abonnement est confirmé !</p>
        <p className="text-sm text-muted-foreground">
          {r.nom} est maintenant abonné à Speedy Menu Pro. Toutes les fonctionnalités sont activées.
          Merci de votre confiance.
        </p>
      </div>
      <button
        aria-label="Fermer"
        onClick={() => {
          window.localStorage.setItem(cle, "1");
          setVu(true);
        }}
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
