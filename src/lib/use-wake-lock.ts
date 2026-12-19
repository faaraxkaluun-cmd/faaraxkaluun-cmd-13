import { useEffect, useState } from "react";

type WakeLockSentinelLike = {
  released?: boolean;
  release: () => Promise<void>;
  addEventListener: (type: "release", listener: () => void) => void;
  removeEventListener: (type: "release", listener: () => void) => void;
};

type NavigatorWithWakeLock = Navigator & {
  wakeLock?: {
    request: (type: "screen") => Promise<WakeLockSentinelLike>;
  };
};

/**
 * Maintient l'écran allumé via la Screen Wake Lock API (si supportée par le navigateur).
 * Gère silencieusement les navigateurs non compatibles et réactive le verrou au retour de l'onglet.
 */
export function useWakeLock(): { supported: boolean; active: boolean } {
  const [supported, setSupported] = useState(false);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof navigator === "undefined") return;
    const nav = navigator as NavigatorWithWakeLock;
    if (!nav.wakeLock || typeof nav.wakeLock.request !== "function") {
      setSupported(false);
      setActive(false);
      return;
    }

    setSupported(true);
    let demonte = false;
    let sentinel: WakeLockSentinelLike | null = null;

    const onRelease = () => {
      if (!demonte) setActive(false);
    };

    const activer = async () => {
      if (demonte || document.visibilityState !== "visible") return;
      if (sentinel && !sentinel.released) return;
      try {
        const verrou = await nav.wakeLock!.request("screen");
        if (demonte) {
          await verrou.release().catch(() => {});
          return;
        }
        sentinel = verrou;
        verrou.addEventListener("release", onRelease);
        setActive(true);
      } catch {
        if (!demonte) setActive(false);
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void activer();
      }
    };

    void activer();
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      demonte = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (sentinel) {
        sentinel.removeEventListener("release", onRelease);
        void sentinel.release().catch(() => {});
        sentinel = null;
      }
      setActive(false);
    };
  }, []);

  return { supported, active };
}
