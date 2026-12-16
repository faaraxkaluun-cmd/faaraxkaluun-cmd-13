import { useEffect, useState } from "react";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

let deferredPromptGlobal: BeforeInstallPromptEvent | null = null;
let installedGlobal = false;
const listeners = new Set<() => void>();
let initialized = false;

function notifyAll() {
  for (const fn of listeners) fn();
}

function ensureGlobalListeners() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  if (isStandalone) {
    installedGlobal = true;
  }

  window.addEventListener("beforeinstallprompt", (e: Event) => {
    e.preventDefault();
    deferredPromptGlobal = e as BeforeInstallPromptEvent;
    notifyAll();
  });

  window.addEventListener("appinstalled", () => {
    installedGlobal = true;
    deferredPromptGlobal = null;
    notifyAll();
  });
}

if (typeof window !== "undefined") {
  ensureGlobalListeners();
}

export function usePWAInstall() {
  const [hydrated, setHydrated] = useState(false);
  const [, setTick] = useState(0);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    ensureGlobalListeners();
    setHydrated(true);

    const forceUpdate = () => setTick((t) => t + 1);
    listeners.add(forceUpdate);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    return () => {
      listeners.delete(forceUpdate);
    };
  }, []);

  const install = async (): Promise<boolean> => {
    if (!deferredPromptGlobal) return false;
    await deferredPromptGlobal.prompt();
    const { outcome } = await deferredPromptGlobal.userChoice;
    if (outcome === "accepted") {
      installedGlobal = true;
      deferredPromptGlobal = null;
      notifyAll();
      return true;
    }
    return false;
  };

  return {
    isInstallable: hydrated ? Boolean(deferredPromptGlobal) : false,
    isInstalled: hydrated ? installedGlobal : false,
    isIOS: hydrated ? isIOS : false,
    install,
  };
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine !== false : true);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return isOnline;
}
