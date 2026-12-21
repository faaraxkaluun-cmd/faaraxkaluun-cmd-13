import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import type { Role } from "@/lib/auth";

export type RestaurantCourant = {
  id: string;
  nom: string;
  slug: string;
  logo_url: string | null;
  adresse: string | null;
  telephone: string | null;
  statut_abonnement: string;
  forfait: string;
  cycle_abonnement: string | null;
  abonnement_expire_le: string | null;
};

export type EspaceCourant = {
  user_id: string;
  email: string;
  nom_complet: string;
  role: Role;
  restaurant: RestaurantCourant | null;
};

/** Profil et restaurant de la personne connectée (null pendant le chargement). */
export function useEspace(): EspaceCourant | null {
  const [espace, setEspace] = useState<EspaceCourant | null>(null);
  useEffect(() => {
    let actif = true;
    void (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const { data: p } = await supabase
        .from("profiles")
        .select("nom_complet, role, restaurant_id, actif, approuve_par_gerant")
        .eq("user_id", u.user.id)
        .maybeSingle();
      if (!p) return;
      if (!p.actif || p.approuve_par_gerant === false) {
        await supabase.auth.signOut();
        if (typeof window !== "undefined") {
          window.location.replace("/auth?raison=bloque");
        }
        return;
      }
      let restaurant: RestaurantCourant | null = null;
      if (p.restaurant_id) {
        const { data: r } = await supabase
          .from("restaurants")
          .select(
            "id, nom, slug, logo_url, adresse, telephone, statut_abonnement, forfait, cycle_abonnement, abonnement_expire_le",
          )
          .eq("id", p.restaurant_id)
          .maybeSingle();
        restaurant = r ?? null;
      }
      if (actif)
        setEspace({
          user_id: u.user.id,
          email: u.user.email ?? "",
          nom_complet: p.nom_complet,
          role: p.role as Role,
          restaurant,
        });
    })();
    return () => {
      actif = false;
    };
  }, []);
  return espace;
}

export function initiales(nom: string): string {
  return nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m[0]?.toUpperCase())
    .join("");
}
