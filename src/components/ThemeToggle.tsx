import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

export const CLE_THEME_DALBO = "dalbo_theme";
export type ThemeDalbo = "light" | "dark";

export function lireThemeStocke(): ThemeDalbo {
  if (typeof window === "undefined") return "light";
  try {
    return window.localStorage.getItem(CLE_THEME_DALBO) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function appliquerTheme(theme: ThemeDalbo) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeDalbo>("light");

  useEffect(() => {
    const initial = lireThemeStocke();
    setTheme(initial);
    appliquerTheme(initial);

    const surStorage = (e: StorageEvent) => {
      if (e.key === CLE_THEME_DALBO) {
        const suivant: ThemeDalbo = e.newValue === "dark" ? "dark" : "light";
        setTheme(suivant);
        appliquerTheme(suivant);
      }
    };
    const surEvent = (e: Event) => {
      const detail = (e as CustomEvent<ThemeDalbo>).detail;
      const suivant: ThemeDalbo = detail === "dark" ? "dark" : "light";
      setTheme(suivant);
      appliquerTheme(suivant);
    };
    window.addEventListener("storage", surStorage);
    window.addEventListener("dalbo-theme-change", surEvent);
    return () => {
      window.removeEventListener("storage", surStorage);
      window.removeEventListener("dalbo-theme-change", surEvent);
    };
  }, []);

  const basculerTheme = () => {
    const suivant: ThemeDalbo = theme === "dark" ? "light" : "dark";
    setTheme(suivant);
    appliquerTheme(suivant);
    try {
      window.localStorage.setItem(CLE_THEME_DALBO, suivant);
    } catch {
      /* stockage indisponible */
    }
    window.dispatchEvent(new CustomEvent("dalbo-theme-change", { detail: suivant }));
  };

  return { theme, estSombre: theme === "dark", basculerTheme };
}

type ThemeToggleProps = {
  variant?: "light" | "dark";
  labelLight?: string;
  labelDark?: string;
  className?: string;
};

/** Bouton compact soleil / lune persistant le thème clair ou sombre chaud. */
export function ThemeToggle({
  variant = "light",
  labelLight = "Activer le mode clair",
  labelDark = "Activer le mode sombre",
  className,
}: ThemeToggleProps) {
  const { estSombre, basculerTheme } = useTheme();
  const sombreSurface = variant === "dark";

  return (
    <button
      type="button"
      onClick={basculerTheme}
      aria-label={estSombre ? labelLight : labelDark}
      title={estSombre ? labelLight : labelDark}
      aria-pressed={estSombre}
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-full border transition-all duration-200 active:scale-95",
        sombreSurface
          ? "border-sidebar-foreground/20 bg-sidebar-accent/70 text-sidebar-foreground hover:bg-sidebar-foreground/15"
          : "border-border bg-card text-foreground shadow-sm hover:bg-secondary",
        className,
      )}
    >
      {estSombre ? (
        <Sun className="size-4" aria-hidden="true" />
      ) : (
        <Moon className="size-4" aria-hidden="true" />
      )}
    </button>
  );
}
