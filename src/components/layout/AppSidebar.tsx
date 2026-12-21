import * as React from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChefHat,
  ChevronsUpDown,
  Globe2,
  LayoutDashboard,
  LogOut,
  Printer,
  QrCode,
  Users,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  Wallet,
  ExternalLink,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { LIBELLE_ROLE, peutAcceder, type Espace } from "@/lib/auth";
import { initiales, useEspace } from "@/lib/use-espace";
import { LIBELLE_ABONNEMENT } from "@/lib/abonnement";
import { useI18n } from "@/lib/i18n";

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  sonActif?: boolean;
  onToggleSon?: () => void;
}

const NAV: { title: string; url: Espace; icon: typeof QrCode }[] = [
  { title: "Plateforme", url: "/plateforme", icon: Globe2 },
  { title: "Commandes & gestion", url: "/admin", icon: LayoutDashboard },
  { title: "Service en salle", url: "/serveur", icon: Users },
  { title: "Écran cuisine", url: "/cuisine", icon: ChefHat },
  { title: "Caisse", url: "/caisse", icon: Wallet },
  { title: "QR codes des tables", url: "/qr", icon: QrCode },
];

export function AppSidebar({ sonActif = true, onToggleSon, ...props }: AppSidebarProps) {
  const currentPath = useLocation().pathname;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const espace = useEspace();
  const { t } = useI18n();
  const resto = espace?.restaurant;

  const navLabels: Record<Espace, string> = {
    "/plateforme": t.nav.platform,
    "/admin": t.nav.admin,
    "/serveur": t.nav.server,
    "/cuisine": t.nav.kitchen,
    "/caisse": t.nav.cashier,
    "/qr": t.nav.qrCodes,
  };

  async function deconnexion() {
    await queryClient.cancelQueries();
    queryClient.clear();
    try {
      window.sessionStorage.removeItem("dalbo_employe_actif_cuisine");
      window.sessionStorage.removeItem("dalbo_employe_actif_serveur");
      window.sessionStorage.removeItem("dalbo_employe_actif_caisse");
    } catch {
      /* sessionStorage indisponible */
    }
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  const liens = espace ? NAV.filter((n) => peutAcceder(espace.role, n.url)) : [];

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border" {...props}>
      <SidebarHeader className="border-b border-sidebar-border/80 p-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" className="cursor-default">
              <div className="flex aspect-square size-9 items-center justify-center overflow-hidden rounded-lg bg-primary text-primary-foreground">
                {resto?.logo_url ? (
                  <img src={resto.logo_url} alt="" className="size-full object-cover" />
                ) : (
                  <UtensilsCrossed className="size-5" />
                )}
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-display font-bold">
                  {resto?.nom ?? (espace?.role === "SUPER_ADMIN" ? "Dalbo QR" : "…")}
                </span>
                <span className="truncate text-xs text-sidebar-foreground/70">
                  {resto
                    ? (LIBELLE_ABONNEMENT[resto.statut_abonnement] ?? resto.statut_abonnement)
                    : "Plateforme"}
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/60">
            {t.nav.spaces}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {liens.map((item) => {
                const label = navLabels[item.url] ?? item.title;
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={currentPath === item.url} tooltip={label}>
                      <Link to={item.url}>
                        <item.icon className="size-4" />
                        <span className="truncate">{label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {resto ? (
          <SidebarGroup>
            <SidebarGroupLabel className="text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/60">
              {t.nav.clientSide}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild tooltip={t.nav.clientMenu}>
                    <Link
                      to="/r/$slug"
                      params={{ slug: resto.slug }}
                      search={{ table: undefined }}
                      target="_blank"
                    >
                      <ExternalLink className="size-4" />
                      <span>{t.nav.clientMenu}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild tooltip={t.nav.printableMenu}>
                    <Link to="/r/$slug/carte" params={{ slug: resto.slug }}>
                      <Printer className="size-4" />
                      <span>{t.nav.printableMenu}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ) : null}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/80 p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg">
                  <Avatar className="size-8 rounded-lg">
                    <AvatarFallback className="rounded-lg bg-primary/20 font-bold text-primary">
                      {espace ? initiales(espace.nom_complet) : "…"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-xs leading-tight">
                    <span className="truncate font-semibold">{espace?.nom_complet ?? "…"}</span>
                    <span className="truncate text-sidebar-foreground/60">
                      {espace ? LIBELLE_ROLE[espace.role] : ""}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4 opacity-50" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" side="top" align="end">
                <DropdownMenuLabel className="text-xs font-normal">
                  <span className="block truncate font-semibold">{espace?.nom_complet}</span>
                  <span className="block truncate text-muted-foreground">{espace?.email}</span>
                  {espace ? (
                    <Badge variant="outline" className="mt-1 text-[10px]">
                      {LIBELLE_ROLE[espace.role]}
                    </Badge>
                  ) : null}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onToggleSon?.()}>
                  {sonActif ? (
                    <Volume2 className="mr-2 size-4" />
                  ) : (
                    <VolumeX className="mr-2 size-4" />
                  )}
                  {sonActif ? t.common.soundOn : t.common.soundOff}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => void deconnexion()}>
                  <LogOut className="mr-2 size-4" /> {t.common.logout}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
