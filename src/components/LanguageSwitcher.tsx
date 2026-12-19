import { Globe } from "lucide-react";

import { LANGUES, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type LanguageSwitcherProps = {
  variant?: "light" | "dark";
  className?: string;
};

/** Sélecteur de langue compact (FR · AR · EN · SO) avec bascule RTL automatique pour l'arabe. */
export function LanguageSwitcher({ variant = "light", className }: LanguageSwitcherProps) {
  const { lang, setLang } = useI18n();
  const sombre = variant === "dark";

  return (
    <div
      role="group"
      aria-label="Choisir la langue"
      className={cn(
        "inline-flex shrink-0 items-center gap-0.5 rounded-full border p-0.5 text-[11px] font-bold transition-colors",
        sombre
          ? "border-sidebar-foreground/20 bg-sidebar-accent/70 text-sidebar-foreground"
          : "border-border bg-card text-foreground shadow-sm",
        className,
      )}
    >
      <Globe
        className={cn(
          "mx-1 hidden size-3.5 shrink-0 sm:block",
          sombre ? "text-sidebar-foreground/70" : "text-muted-foreground",
        )}
        aria-hidden="true"
      />
      {LANGUES.map((l) => {
        const actif = lang === l.code;
        return (
          <button
            key={l.code}
            type="button"
            onClick={() => setLang(l.code)}
            title={l.nom}
            aria-label={l.nom}
            aria-pressed={actif}
            className={cn(
              "min-h-[28px] rounded-full px-2 py-1 transition-all duration-200 active:scale-95",
              actif
                ? sombre
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                  : "bg-primary text-primary-foreground shadow-sm"
                : sombre
                  ? "text-sidebar-foreground/80 hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            {l.label}
          </button>
        );
      })}
    </div>
  );
}
