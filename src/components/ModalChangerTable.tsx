import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowRightLeft } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { Commande } from "@/lib/menu";

type ModalChangerTableProps = {
  commande: Commande | null;
  ouvert: boolean;
  onFermer: () => void;
  onConfirme: (commandeId: string, nouvelleTable: number) => void;
};

export function ModalChangerTable({
  commande,
  ouvert,
  onFermer,
  onConfirme,
}: ModalChangerTableProps) {
  const [nouvelleTable, setNouvelleTable] = useState<string>("");
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (ouvert && commande) {
      setNouvelleTable(String(commande.numero_table || 1));
    }
  }, [ouvert, commande]);

  const numeroCible = Math.max(0, Math.round(Number(nouvelleTable) || 0));
  const valide = !!commande && numeroCible > 0 && numeroCible !== commande.numero_table;

  async function confirmer(e: React.FormEvent) {
    e.preventDefault();
    if (!commande || !valide || envoi) return;
    setEnvoi(true);
    const { error } = await supabase
      .from("commandes")
      .update({ numero_table: numeroCible })
      .eq("id", commande.id);
    setEnvoi(false);
    if (error) {
      toast.error("Impossible de changer le numéro de table.");
      return;
    }
    toast.success(`Commande #${commande.numero} déplacée vers la Table ${numeroCible}`);
    onConfirme(commande.id, numeroCible);
    onFermer();
  }

  return (
    <Dialog open={ouvert && !!commande} onOpenChange={(v) => !v && onFermer()}>
      <DialogContent className="rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-xl font-bold">
            <ArrowRightLeft className="size-5 text-primary" />
            Changer de table — Commande #{commande?.numero}
          </DialogTitle>
          <DialogDescription>
            Table actuelle :{" "}
            <strong className="text-foreground">
              {commande?.numero_table ? `Table ${commande.numero_table}` : "Non attribuée"}
            </strong>
            . Sélectionnez la nouvelle table.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void confirmer(e)} className="space-y-4">
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => {
              const actuelle = commande?.numero_table === n;
              const selectionnee = numeroCible === n;
              return (
                <button
                  key={n}
                  type="button"
                  disabled={actuelle}
                  onClick={() => setNouvelleTable(String(n))}
                  className={cn(
                    "aspect-square rounded-xl border text-sm font-bold transition-colors",
                    actuelle
                      ? "cursor-not-allowed border-dashed bg-muted text-muted-foreground opacity-60"
                      : selectionnee
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground",
                  )}
                >
                  {n}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="numero-table-manuel">Ou saisissez un numéro de table</Label>
            <Input
              id="numero-table-manuel"
              type="number"
              min={1}
              max={999}
              value={nouvelleTable}
              onChange={(e) => setNouvelleTable(e.target.value)}
              placeholder="Ex. 15"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" className="rounded-full" onClick={onFermer}>
              Annuler
            </Button>
            <Button type="submit" className="rounded-full" disabled={!valide || envoi}>
              {envoi ? "Déplacement…" : `Déplacer vers Table ${numeroCible || "?"}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
