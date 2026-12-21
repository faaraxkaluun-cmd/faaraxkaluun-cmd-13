import * as React from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  Bell,
  CloudOff,
  ExternalLink,
  QrCode,
  Radio,
  Volume2,
  VolumeX,
  Store,
  ChevronRight,
} from "lucide-react";

import { AppSidebar } from "@/components/layout/AppSidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { jouerBip } from "@/lib/menu";
import { useEspace } from "@/lib/use-espace";
import { ACCUEIL_PAR_ROLE } from "@/lib/auth";
import { InstallAppButton } from "@/components/InstallAppButton";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useI18n } from "@/lib/i18n";

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const location = useLocation();
  const currentPath = location.pathname;
  const espace = useEspace();
  const { t } = useI18n();

  const [enLigne, setEnLigne] = React.useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [sonActif, setSonActif] = React.useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return window.localStorage.getItem("son_actif") !== "false";
  });

  React.useEffect(() => {
    const handleOnline = () => {
      setEnLigne(true);
      toast.success("Connexion réseau rétablie.");
    };
    const handleOffline = () => {
      setEnLigne(false);
      toast.error("Connexion réseau interrompue. Mode hors-ligne activé.");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const toggleSon = () => {
    setSonActif((prev) => {
      const suivant = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem("son_actif", String(suivant));
      }
      if (suivant) {
        jouerBip();
        toast.success("Alertes sonores activées.");
      } else {
        toast.info("Alertes sonores désactivées.");
      }
      return suivant;
    });
  };

  // Titre et fil d'Ariane dynamiques selon la route active
  const infoRoute = React.useMemo(() => {
    switch (currentPath) {
      case "/cuisine":
        return {
          titre: t.nav.kdsTitle,
          parent: t.nav.ops,
        };
      case "/serveur":
        return {
          titre: t.nav.serverTitle,
          parent: t.nav.ops,
        };
      case "/caisse":
        return {
          titre: t.nav.cashier,
          parent: t.nav.ops,
        };
      case "/qr":
        return {
          titre: t.nav.qrCodes,
          parent: t.nav.administration,
        };
      case "/plateforme":
        return {
          titre: t.nav.platform,
          parent: t.nav.administration,
        };
      case "/admin":
      default:
        return {
          titre: t.nav.adminTitle,
          parent: t.nav.administration,
        };
    }
  }, [currentPath, t]);

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar sonActif={sonActif} onToggleSon={toggleSon} />
        <SidebarInset className="flex flex-1 flex-col overflow-hidden">
          {/* Barre supérieure du Layout Shell */}
          <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b bg-card/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/75">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="-ml-1 h-8 w-8 text-foreground/80 hover:text-foreground" />
              <Separator orientation="vertical" className="mr-2 h-4" />

              <Breadcrumb className="hidden sm:block">
                <BreadcrumbList>
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild>
                      <Link
                        to={espace ? ACCUEIL_PAR_ROLE[espace.role] : "/auth"}
                        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                      >
                        <Store className="size-3.5" />
                        <span>{espace?.restaurant?.nom ?? "Dalbo QR"}</span>
                      </Link>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <span className="text-xs text-muted-foreground">{infoRoute.parent}</span>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage className="text-xs font-semibold text-foreground">
                      {infoRoute.titre}
                    </BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>

              <div className="sm:hidden font-display text-sm font-bold text-foreground">
                {infoRoute.titre}
              </div>
            </div>

            {/* Actions à droite : Langues, Statut réseau, Son, Menu Client */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <LanguageSwitcher variant="light" />

              {/* Badge statut connexion */}
              <div
                className={`flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium transition-colors sm:px-2.5 ${
                  enLigne
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-destructive/10 text-destructive"
                }`}
              >
                {enLigne ? (
                  <>
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                    </span>
                    <span className="hidden lg:inline text-[11px] font-medium">
                      {t.common.liveActive}
                    </span>
                  </>
                ) : (
                  <>
                    <CloudOff className="size-3" />
                    <span className="hidden sm:inline text-[11px] font-medium">
                      {t.common.offline}
                    </span>
                  </>
                )}
              </div>

              {/* Bouton de contrôle du signal sonore */}
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleSon}
                className="h-9 w-9 text-muted-foreground hover:text-foreground"
                title={sonActif ? t.common.soundOn : t.common.soundOff}
              >
                {sonActif ? (
                  <Volume2 className="size-4 text-primary" />
                ) : (
                  <VolumeX className="size-4 opacity-50" />
                )}
                <span className="sr-only">Toggle son</span>
              </Button>

              {/* Raccourci d'installation PWA */}
              <InstallAppButton variant="outline" className="hidden lg:inline-flex h-9" />

              {/* Raccourci vers la vue client QR */}
              {espace?.restaurant ? (
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="hidden sm:inline-flex h-9 gap-1.5 text-xs font-medium"
                >
                  <Link
                    to="/r/$slug"
                    params={{ slug: espace.restaurant.slug }}
                    search={{ table: undefined }}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <QrCode className="size-3.5" />
                    <span>{t.common.viewClientQr}</span>
                    <ExternalLink className="size-3 opacity-60 ml-0.5" />
                  </Link>
                </Button>
              ) : null}
            </div>
          </header>

          {/* Conteneur principal fluide */}
          <div className="flex-1 overflow-y-auto">{children}</div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
