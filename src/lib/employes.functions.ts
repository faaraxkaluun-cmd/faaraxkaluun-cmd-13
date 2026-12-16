import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

type Role = "SUPER_ADMIN" | "ADMIN_RESTAURANT" | "SERVEUR" | "CUISINE" | "CAISSIER";

type EntreeEmploye = {
  nom_complet: string;
  email: string;
  mot_de_passe: string;
  role: Role;
  /** Réservé au super administrateur : restaurant cible. */
  restaurant_id?: string | null;
};

function valider(input: EntreeEmploye): EntreeEmploye {
  if (!input.email?.includes("@")) throw new Error("Adresse e-mail invalide.");
  if (!input.mot_de_passe || input.mot_de_passe.length < 8) {
    throw new Error("Le mot de passe doit contenir au moins 8 caractères.");
  }
  if (!input.nom_complet?.trim()) throw new Error("Le nom complet est obligatoire.");
  return input;
}

/** Crée un compte employé. Seul un administrateur de restaurant (ou le super admin) peut le faire. */
export const creerEmploye = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(valider)
  .handler(async ({ data, context }) => {
    const { data: moi } = await context.supabase
      .from("profiles")
      .select("role, restaurant_id")
      .eq("user_id", context.userId)
      .maybeSingle();

    if (!moi) throw new Error("Profil introuvable.");
    const estSuper = moi.role === "SUPER_ADMIN";
    if (!estSuper && moi.role !== "ADMIN_RESTAURANT") {
      throw new Error("Vous n'avez pas le droit de créer un employé.");
    }

    const restaurantId = estSuper ? (data.restaurant_id ?? moi.restaurant_id) : moi.restaurant_id;
    if (!restaurantId) throw new Error("Aucun restaurant associé.");
    if (!estSuper && data.role === "SUPER_ADMIN") {
      throw new Error("Rôle non autorisé.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: cree, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email.trim().toLowerCase(),
      password: data.mot_de_passe,
      email_confirm: true,
      user_metadata: { nom_complet: data.nom_complet.trim() },
    });
    if (error || !cree.user) {
      throw new Error(
        error?.message?.includes("already")
          ? "Un compte existe déjà avec cette adresse e-mail."
          : (error?.message ?? "Création du compte impossible."),
      );
    }

    const { error: erreurProfil } = await supabaseAdmin.from("profiles").upsert(
      {
        user_id: cree.user.id,
        nom_complet: data.nom_complet.trim(),
        role: data.role,
        restaurant_id: restaurantId,
        actif: true,
      },
      { onConflict: "user_id" },
    );
    if (erreurProfil) {
      await supabaseAdmin.auth.admin.deleteUser(cree.user.id);
      throw new Error("Le compte n'a pas pu être enregistré.");
    }

    return { ok: true as const, user_id: cree.user.id };
  });

type RoleEquipe = "SERVEUR" | "CUISINE" | "CAISSIER";
const ROLES_EQUIPE: RoleEquipe[] = ["SERVEUR", "CUISINE", "CAISSIER"];

function verifierRole(role: string): RoleEquipe {
  if (!ROLES_EQUIPE.includes(role as RoleEquipe)) throw new Error("Rôle non autorisé.");
  return role as RoleEquipe;
}

/** Vérifie que l'appelant est gérant ; renvoie son restaurant. */
async function monRestaurant(context: {
  supabase: SupabaseClient<Database>;
  userId: string;
}): Promise<string> {
  const { data: moi } = await context.supabase
    .from("profiles")
    .select("role, restaurant_id")
    .eq("user_id", context.userId)
    .maybeSingle();
  if (!moi || moi.role !== "ADMIN_RESTAURANT" || !moi.restaurant_id) {
    throw new Error("Seul le gérant du restaurant peut gérer l'équipe.");
  }
  return moi.restaurant_id as string;
}

/** Charge un employé du restaurant de l'appelant (jamais le gérant lui-même). */
async function employeDuRestaurant(
  admin: SupabaseClient<Database>,
  restaurantId: string,
  userId: string,
) {
  const { data } = await admin
    .from("profiles")
    .select("user_id, role, restaurant_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (
    !data ||
    data.restaurant_id !== restaurantId ||
    !ROLES_EQUIPE.includes(data.role as RoleEquipe)
  ) {
    throw new Error("Employé introuvable.");
  }
  return data;
}

export type MembreEquipe = {
  user_id: string;
  nom_complet: string;
  email: string;
  role: RoleEquipe;
  actif: boolean;
  invitation_acceptee: boolean;
};

export const listerEquipe = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MembreEquipe[]> => {
    const restaurantId = await monRestaurant(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profils } = await supabaseAdmin
      .from("profiles")
      .select("user_id, nom_complet, role, actif")
      .eq("restaurant_id", restaurantId)
      .in("role", ROLES_EQUIPE)
      .order("created_at");
    const membres: MembreEquipe[] = [];
    for (const p of profils ?? []) {
      const { data: u } = await supabaseAdmin.auth.admin.getUserById(p.user_id);
      membres.push({
        user_id: p.user_id,
        nom_complet: p.nom_complet,
        email: u.user?.email ?? "",
        role: p.role as RoleEquipe,
        actif: p.actif,
        invitation_acceptee: !!u.user?.last_sign_in_at,
      });
    }
    return membres;
  });

export const inviterEmploye = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { nom_complet: string; email: string; role: string; redirectTo: string }) => {
    if (!d.email?.includes("@")) throw new Error("Adresse e-mail invalide.");
    if (!d.nom_complet?.trim()) throw new Error("Le nom complet est obligatoire.");
    return { ...d, role: verifierRole(d.role) };
  })
  .handler(async ({ data, context }) => {
    const restaurantId = await monRestaurant(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const redirect = new URL(data.redirectTo);
    const { data: inv, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(
      data.email.trim().toLowerCase(),
      {
        redirectTo: `${redirect.origin}/reset-password`,
        data: { nom_complet: data.nom_complet.trim() },
      },
    );
    if (error || !inv.user) {
      throw new Error(
        error?.message?.toLowerCase().includes("already")
          ? "Un compte existe déjà avec cette adresse e-mail."
          : "L'invitation n'a pas pu être envoyée.",
      );
    }
    const { error: e2 } = await supabaseAdmin.from("profiles").upsert(
      {
        user_id: inv.user.id,
        nom_complet: data.nom_complet.trim(),
        role: data.role,
        restaurant_id: restaurantId,
        actif: true,
      },
      { onConflict: "user_id" },
    );
    if (e2) {
      await supabaseAdmin.auth.admin.deleteUser(inv.user.id);
      throw new Error("L'employé n'a pas pu être enregistré.");
    }
    return { ok: true as const };
  });

export const modifierEmploye = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { user_id: string; role?: string; actif?: boolean }) => ({
    user_id: d.user_id,
    role: d.role ? verifierRole(d.role) : undefined,
    actif: typeof d.actif === "boolean" ? d.actif : undefined,
  }))
  .handler(async ({ data, context }) => {
    const restaurantId = await monRestaurant(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await employeDuRestaurant(supabaseAdmin, restaurantId, data.user_id);
    const maj: { role?: RoleEquipe; actif?: boolean } = {};
    if (data.role) maj.role = data.role;
    if (data.actif !== undefined) maj.actif = data.actif;
    const { error } = await supabaseAdmin.from("profiles").update(maj).eq("user_id", data.user_id);
    if (error) throw new Error("Modification impossible.");
    return { ok: true as const };
  });

export const supprimerEmploye = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { user_id: string }) => d)
  .handler(async ({ data, context }) => {
    const restaurantId = await monRestaurant(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await employeDuRestaurant(supabaseAdmin, restaurantId, data.user_id);
    await supabaseAdmin.from("profiles").delete().eq("user_id", data.user_id);
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.user_id);
    if (error) throw new Error("Suppression impossible.");
    return { ok: true as const };
  });
