import { useState } from "react";
import { Download, PlusSquare, Share, Smartphone, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { usePWAInstall } from "@/lib/use-pwa-install";
import { cn } from "@/lib/utils";

/**
 * Bouton « Télécharger l'app » pour installer Speedy Menu Pro comme application.
 * Android/Chrome/Desktop : déclenche la boîte d'installation native (beforeinstallprompt).
 * iPhone/iPad Safari : ouvre un guide visuel « Partager → Sur l'écran d'accueil ».
 */
export function InstallAppButton({
  className,
  variant = "default",
}: {
  className?: string;
  variant?: "default" | "outline" | "secondary" | "ghost";
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  async function installer() {
    if (isInstallable) {
      await install();
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
      return;
    }
    toast.info("Installer l'application", {
      description:
        "Ouvrez le menu ⋮ de votre navigateur puis sélectionnez « Installer l'application » ou « Ajouter à l'écran d'accueil ».",
      duration: 9000,
    });
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant={variant}
        onClick={installer}
        className={cn("gap-1.5 rounded-full text-xs font-semibold", className)}
      >
        {isIOS ? <Share className="size-3.5" /> : <Download className="size-3.5" />}
        Télécharger l'app
      </Button>

      {showIOSGuide ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border bg-card p-6 text-card-foreground shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Smartphone className="size-5" />
                </div>
                <div>
                  <h3 id="ios-install-title" className="font-display text-base font-bold">
                    Installer sur iPhone / iPad
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Ajout rapide sur l'écran d'accueil
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Fermer"
              >
                <X className="size-4" />
              </button>
            </div>

            <ol className="mt-4 space-y-3 text-sm text-foreground/90">
              <li className="flex items-center gap-3 rounded-2xl bg-muted/60 p-3">
                <Share className="size-5 shrink-0 text-primary" />
                <span>
                  1. Touchez le bouton <strong>Partager</strong> dans la barre Safari.
                </span>
              </li>
              <li className="flex items-center gap-3 rounded-2xl bg-muted/60 p-3">
                <PlusSquare className="size-5 shrink-0 text-primary" />
                <span>
                  2. Faites défiler et choisissez <strong>Sur l'écran d'accueil</strong>.
                </span>
              </li>
            </ol>

            <Button
              type="button"
              className="mt-5 w-full rounded-2xl"
              onClick={() => setShowIOSGuide(false)}
            >
              Compris
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
