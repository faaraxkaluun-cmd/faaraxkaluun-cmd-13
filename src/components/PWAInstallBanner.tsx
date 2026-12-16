import { useEffect, useState } from "react";
import { Download, Smartphone, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { usePWAInstall } from "@/lib/use-pwa-install";

const STORAGE_DISMISS_KEY = "speedy_menu_pwa_banner_dismissed";

export function PWAInstallBanner() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(true);
  const [showIOSModal, setShowIOSModal] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      setDismissed(window.sessionStorage.getItem(STORAGE_DISMISS_KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  if (isInstalled || dismissed) return null;

  // Afficher la bannière dès que l'installation native est prête (Android/Chrome/Edge)
  // ou sur iOS Safari mobile pour guider l'utilisateur.
  if (!isInstallable && !isIOS) return null;

  function fermer() {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(STORAGE_DISMISS_KEY, "1");
    } catch {
      /* sessionStorage indisponible */
    }
  }

  async function declencherInstall() {
    if (isInstallable) {
      const ok = await install();
      if (ok) fermer();
      return;
    }
    if (isIOS) {
      setShowIOSModal(true);
    }
  }

  return (
    <>
      <div className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-md rounded-2xl border bg-card/95 p-3.5 text-card-foreground shadow-xl backdrop-blur supports-[backdrop-filter]:bg-card/85">
        <div className="flex items-center gap-3">
          <img
            src="/icon-192.png"
            alt="Speedy Menu Pro"
            className="size-11 shrink-0 rounded-xl border"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-sm font-bold">Speedy Menu Pro</p>
            <p className="truncate text-xs text-muted-foreground">
              Installer l'application sur votre écran d'accueil
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={declencherInstall}
            className="shrink-0 gap-1.5 rounded-xl text-xs font-semibold"
          >
            <Download className="size-3.5" />
            Installer
          </Button>
          <button
            type="button"
            onClick={fermer}
            aria-label="Masquer"
            className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {showIOSModal ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowIOSModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border bg-card p-6 text-card-foreground shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Smartphone className="size-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold">Installer sur iOS</h3>
                <p className="text-xs text-muted-foreground">
                  Touchez Partager puis « Sur l'écran d'accueil ».
                </p>
              </div>
            </div>
            <Button
              type="button"
              className="mt-4 w-full rounded-2xl"
              onClick={() => {
                setShowIOSModal(false);
                fermer();
              }}
            >
              Fermer
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
