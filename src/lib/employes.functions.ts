import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import type { RoleEquipe } from "@/lib/auth";

const ROLES_EQUIPE: RoleEquipe[] = ["CUISINE", "SERVEUR", "CAISSIER"];

const schemaRoleEquipe = z.enum(["CUISINE", "SERVEUR", "CAISSIER"], {
  errorMap: () => ({
    message: "Rôle non autorisé (Cuisine, Serveur ou Caissier uniquement).",
  }),
});

const schemaPin = z
  .string()
  .trim()
  .regex(/^\d{4}$/, "Le code PIN doit contenir exactement 4 chiffres.");

const schemaCreationEmploye = z.object({
  nom_complet: z
    .string()
    .trim()
    .min(2, "Le nom complet est obligatoire.")
    .max(80, "Nom trop long."),
  email: z.string().trim().email("Adresse e-mail invalide.").max(160),
  mot_de_passe: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères.").max(72),
  role: schemaRoleEquipe,
  telephone: z.string().trim().max(24).optional().default(""),
  pin: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine((v) => v === "" || /^\d{4}$/.test(v), {
      message: "Le code PIN doit contenir exactement 4 chiffres.",
    }),
});

const schemaModifierRole = z.object({
  user_id: z.string().uuid("Identifiant employé invalide."),
  role: schemaRoleEquipe,
});

const schemaDefinirPin = z.object({
  user_id: z.string().uuid("Identifiant employé invalide."),
  pin: schemaPin,
});

const schemaBasculerStatut = z.object({
  user_id: z.string().uuid("Identifiant employé invalide."),
  actif: z.boolean(),
});

const schemaSupprimerEmploye = z.object({
  user_id: z.string().uuid("Identifiant employé invalide."),
});

type ContexteAuth = {
  supabase: SupabaseClient<Database>;
  userId: string;
};

/**
 * Vérifie côté serveur que l'appelant est un ADMIN_RESTAURANT actif et approuvé,
 * et renvoie son restaurant_id lu exclusivement depuis public.profiles.
 */
async function monRestaurantGerant(context: ContexteAuth): Promise<{
  restaurantId: string;
  acteurId: string;
}> {
  const { data: moi, error } = await context.supabase
    .from("profiles")
    .select("role, restaurant_id, actif, approuve_par_gerant")
    .eq("user_id", context.userId)
    .maybeSingle();

  if (error || !moi) {
    throw new Error("Profil introuvable.");
  }
  if (moi.role !== "ADMIN_RESTAURANT") {
    throw new Error("Seul l'administrateur du restaurant peut gérer l'équipe.");
  }
  if (!moi.actif || moi.approuve_par_gerant === false) {
    throw new Error("Compte en attente de validation ou désactivé par le gérant.");
  }
  if (!moi.restaurant_id) {
    throw new Error("Aucun restaurant associé à votre compte.");
  }
  return { restaurantId: moi.restaurant_id, acteurId: context.userId };
}

/** Vérifie qu'un employé appartient au restaurant de l'appelant et possède un rôle d'équipe. */
async function employeDuRestaurant(
  admin: SupabaseClient<Database>,
  restaurantId: string,
  userId: string,
) {
  const { data } = await admin
    .from("profiles")
    .select("user_id, nom_complet, role, restaurant_id, actif")
    .eq("user_id", userId)
    .maybeSingle();

  if (
    !data ||
    data.restaurant_id !== restaurantId ||
    !ROLES_EQUIPE.includes(data.role as RoleEquipe)
  ) {
    throw new Error("Employé introuvable dans votre restaurant.");
  }
  return data;
}

async function enregistrerJournal(
  admin: SupabaseClient<Database>,
  entree: {
    restaurant_id: string;
    user_id: string | null;
    acteur_id: string;
    action: string;
    details: string;
  },
) {
  try {
    await admin.from("journal_equipe").insert(entree);
  } catch {
    /* Le journal ne doit pas bloquer l'action principale si la table est en cours de migration. */
  }
}

async function appelerRpcDefinirPin(client: SupabaseClient<Database>, userId: string, pin: string) {
  const { error } = await client.rpc("definir_pin_employe", {
    p_user_id: userId,
    p_pin: pin,
  });
  if (!error) return;

  // Compatibilité si la fonction SQL utilise des noms de paramètres sans préfixe p_.
  const message = (error.message ?? "").toLowerCase();
  if (error.code === "PGRST202" || message.includes("could not find the function")) {
    const fallback = await (
      client as unknown as {
        rpc: (
          fn: string,
          args: Record<string, unknown>,
        ) => Promise<{ error: { message?: string } | null }>;
      }
    ).rpc("definir_pin_employe", {
      user_id: userId,
      pin,
    });
    if (!fallback.error) return;
    throw new Error(fallback.error.message || "Impossible d'enregistrer le code PIN.");
  }
  throw new Error(error.message || "Impossible d'enregistrer le code PIN.");
}

async function appelerRpcBasculerStatut(
  client: SupabaseClient<Database>,
  userId: string,
  actif: boolean,
) {
  const { error } = await client.rpc("basculer_statut_employe", {
    p_user_id: userId,
    p_actif: actif,
  });
  if (!error) return;

  const message = (error.message ?? "").toLowerCase();
  if (error.code === "PGRST202" || message.includes("could not find the function")) {
    const fallback = await (
      client as unknown as {
        rpc: (
          fn: string,
          args: Record<string, unknown>,
        ) => Promise<{ error: { message?: string } | null }>;
      }
    ).rpc("basculer_statut_employe", {
      user_id: userId,
      actif,
    });
    if (!fallback.error) return;
    throw new Error(fallback.error.message || "Impossible de modifier le statut de l'employé.");
  }
  throw new Error(error.message || "Impossible de modifier le statut de l'employé.");
}

/**
 * Crée un employé (CUISINE, SERVEUR ou CAISSIER uniquement) rattaché au restaurant
 * du gérant appelant, avec confirmation d'e-mail automatique et PIN optionnel.
 */
export const creerEmploye = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const parsed = schemaCreationEmploye.safeParse(input);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "Données invalides.");
    }
    return parsed.data;
  })
  .handler(async ({ data, context }) => {
    const { restaurantId, acteurId } = await monRestaurantGerant(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: cree, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email.toLowerCase(),
      password: data.mot_de_passe,
      email_confirm: true,
      user_metadata: { nom_complet: data.nom_complet },
    });

    if (error || !cree.user) {
      throw new Error(
        error?.message?.toLowerCase().includes("already")
          ? "Un compte existe déjà avec cette adresse e-mail."
          : "Création du compte employé impossible.",
      );
    }

    const { error: erreurProfil } = await supabaseAdmin.from("profiles").upsert(
      {
        user_id: cree.user.id,
        nom_complet: data.nom_complet,
        role: data.role,
        restaurant_id: restaurantId,
        telephone: data.telephone || null,
        actif: true,
        approuve_par_gerant: true,
      },
      { onConflict: "user_id" },
    );

    if (erreurProfil) {
      await supabaseAdmin.auth.admin.deleteUser(cree.user.id);
      throw new Error("Le profil de l'employé n'a pas pu être enregistré.");
    }

    let pinConfigure = false;
    let erreurPin: string | null = null;
    if (data.pin) {
      try {
        await appelerRpcDefinirPin(context.supabase, cree.user.id, data.pin);
        pinConfigure = true;
      } catch (err) {
        erreurPin =
          err instanceof Error ? err.message : "Le code PIN devra être défini manuellement.";
      }
    }

    await enregistrerJournal(supabaseAdmin, {
      restaurant_id: restaurantId,
      user_id: cree.user.id,
      acteur_id: acteurId,
      action: "employe_cree",
      details: `${data.nom_complet} ajouté (${data.role})${pinConfigure ? " avec PIN" : ""}`,
    });

    return {
      ok: true as const,
      user_id: cree.user.id,
      pin_configure: pinConfigure,
      avertissement_pin: erreurPin,
    };
  });

export type MembreEquipe = {
  user_id: string;
  nom_complet: string;
  email: string;
  telephone: string | null;
  role: RoleEquipe;
  actif: boolean;
  approuve_par_gerant: boolean;
  pin_configure: boolean;
  invitation_acceptee: boolean;
};

export type EntreeJournalEquipe = {
  id: string;
  user_id: string | null;
  nom_employe: string | null;
  acteur_id: string | null;
  action: string;
  details: string | null;
  created_at: string;
};

/**
 * Liste les employés du restaurant du gérant appelant sans jamais sélectionner
 * ni renvoyer la colonne code_pin_hash.
 */
export const listerEquipe = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MembreEquipe[]> => {
    const { restaurantId } = await monRestaurantGerant(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: profils, error } = await supabaseAdmin
      .from("profiles")
      .select("user_id, nom_complet, role, telephone, actif, approuve_par_gerant")
      .eq("restaurant_id", restaurantId)
      .in("role", ROLES_EQUIPE)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error("Impossible de charger la liste de l'équipe.");
    }

    // Calcule le booléen "PIN configuré" côté serveur sans jamais sélectionner code_pin_hash.
    const idsAvecPin = new Set<string>();
    try {
      const { data: avecPin } = await supabaseAdmin
        .from("profiles")
        .select("user_id")
        .eq("restaurant_id", restaurantId)
        .in("role", ROLES_EQUIPE)
        .not("code_pin_hash", "is", null);
      for (const row of avecPin ?? []) {
        if (row.user_id) idsAvecPin.add(row.user_id);
      }
    } catch {
      /* colonne absente ou non accessible dans cet environnement */
    }

    const membres: MembreEquipe[] = [];
    for (const p of profils ?? []) {
      const { data: u } = await supabaseAdmin.auth.admin.getUserById(p.user_id);
      membres.push({
        user_id: p.user_id,
        nom_complet: p.nom_complet,
        email: u.user?.email ?? "",
        telephone: p.telephone ?? null,
        role: p.role as RoleEquipe,
        actif: Boolean(p.actif),
        approuve_par_gerant: p.approuve_par_gerant !== false,
        pin_configure: idsAvecPin.has(p.user_id),
        invitation_acceptee: Boolean(u.user?.last_sign_in_at),
      });
    }
    return membres;
  });

/** Retourne les dernières entrées du journal d'activité de l'équipe du restaurant. */
export const listerJournalEquipe = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<EntreeJournalEquipe[]> => {
    const { restaurantId } = await monRestaurantGerant(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: lignes, error } = await supabaseAdmin
      .from("journal_equipe")
      .select("id, user_id, acteur_id, action, details, created_at")
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false })
      .limit(25);

    if (error || !lignes) return [];

    const { data: profils } = await supabaseAdmin
      .from("profiles")
      .select("user_id, nom_complet")
      .eq("restaurant_id", restaurantId);
    const nomsParId = new Map((profils ?? []).map((p) => [p.user_id, p.nom_complet]));

    return lignes.map((l) => ({
      id: l.id,
      user_id: l.user_id,
      nom_employe: l.user_id ? (nomsParId.get(l.user_id) ?? null) : null,
      acteur_id: l.acteur_id,
      action: l.action,
      details: l.details,
      created_at: l.created_at,
    }));
  });

/** Modifie le rôle d'un employé (CUISINE, SERVEUR ou CAISSIER uniquement) et trace dans journal_equipe. */
export const modifierRoleEmploye = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const parsed = schemaModifierRole.safeParse(input);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "Données invalides.");
    }
    return parsed.data;
  })
  .handler(async ({ data, context }) => {
    const { restaurantId, acteurId } = await monRestaurantGerant(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const cible = await employeDuRestaurant(supabaseAdmin, restaurantId, data.user_id);

    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ role: data.role })
      .eq("user_id", data.user_id)
      .eq("restaurant_id", restaurantId);
    if (error) throw new Error("Impossible de modifier le rôle.");

    await enregistrerJournal(supabaseAdmin, {
      restaurant_id: restaurantId,
      user_id: data.user_id,
      acteur_id: acteurId,
      action: "changement_role",
      details: `${cible.nom_complet} : ${cible.role} → ${data.role}`,
    });

    return { ok: true as const };
  });

/** Définit ou modifie le code PIN à 4 chiffres d'un employé via la RPC SQL definir_pin_employe. */
export const definirPinEmploye = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const parsed = schemaDefinirPin.safeParse(input);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "Code PIN invalide.");
    }
    return parsed.data;
  })
  .handler(async ({ data, context }) => {
    const { restaurantId, acteurId } = await monRestaurantGerant(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const cible = await employeDuRestaurant(supabaseAdmin, restaurantId, data.user_id);

    await appelerRpcDefinirPin(context.supabase, data.user_id, data.pin);

    await enregistrerJournal(supabaseAdmin, {
      restaurant_id: restaurantId,
      user_id: data.user_id,
      acteur_id: acteurId,
      action: "pin_configure",
      details: `Code PIN mis à jour pour ${cible.nom_complet}`,
    });

    return { ok: true as const };
  });

/** Active ou suspend un employé via la RPC SQL basculer_statut_employe. */
export const basculerStatutEmploye = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const parsed = schemaBasculerStatut.safeParse(input);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? "Requête invalide.");
    }
    return parsed.data;
  })
  .handler(async ({ data, context }) => {
    const { restaurantId, acteurId } = await monRestaurantGerant(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const cible = await employeDuRestaurant(supabaseAdmin, restaurantId, data.user_id);

    await appelerRpcBasculerStatut(context.supabase, data.user_id, data.actif);

    await enregistrerJournal(supabaseAdmin, {
      restaurant_id: restaurantId,
      user_id: data.user_id,
      acteur_id: acteurId,
      action: data.actif ? "compte_active" : "compte_suspendu",
      details: `${cible.nom_complet} ${data.actif ? "réactivé" : "suspendu"}`,
    });

    return { ok: true as const };
  });

export const inviterEmploye = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { nom_complet: string; email: string; role: string; redirectTo: string }) => {
    if (!d.email?.includes("@")) throw new Error("Adresse e-mail invalide.");
    if (!d.nom_complet?.trim()) throw new Error("Le nom complet est obligatoire.");
    const parsedRole = schemaRoleEquipe.safeParse(d.role);
    if (!parsedRole.success) throw new Error("Rôle non autorisé.");
    return { ...d, role: parsedRole.data };
  })
  .handler(async ({ data, context }) => {
    const { restaurantId, acteurId } = await monRestaurantGerant(context);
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
        approuve_par_gerant: true,
      },
      { onConflict: "user_id" },
    );
    if (e2) {
      await supabaseAdmin.auth.admin.deleteUser(inv.user.id);
      throw new Error("L'employé n'a pas pu être enregistré.");
    }
    await enregistrerJournal(supabaseAdmin, {
      restaurant_id: restaurantId,
      user_id: inv.user.id,
      acteur_id: acteurId,
      action: "employe_invite",
      details: `Invitation envoyée à ${data.nom_complet.trim()} (${data.role})`,
    });
    return { ok: true as const };
  });

export const modifierEmploye = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { user_id: string; role?: string; actif?: boolean }) => {
    const idParsed = z.string().uuid().safeParse(d.user_id);
    if (!idParsed.success) throw new Error("Identifiant employé invalide.");
    let role: RoleEquipe | undefined;
    if (d.role !== undefined) {
      const rp = schemaRoleEquipe.safeParse(d.role);
      if (!rp.success) throw new Error("Rôle non autorisé.");
      role = rp.data;
    }
    return {
      user_id: idParsed.data,
      role,
      actif: typeof d.actif === "boolean" ? d.actif : undefined,
    };
  })
  .handler(async ({ data, context }) => {
    const { restaurantId } = await monRestaurantGerant(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await employeDuRestaurant(supabaseAdmin, restaurantId, data.user_id);
    const maj: { role?: RoleEquipe; actif?: boolean } = {};
    if (data.role) maj.role = data.role;
    if (data.actif !== undefined) maj.actif = data.actif;
    const { error } = await supabaseAdmin
      .from("profiles")
      .update(maj)
      .eq("user_id", data.user_id)
      .eq("restaurant_id", restaurantId);
    if (error) throw new Error("Modification impossible.");
    return { ok: true as const };
  });

export const supprimerEmploye = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const parsed = schemaSupprimerEmploye.safeParse(input);
    if (!parsed.success) throw new Error("Identifiant employé invalide.");
    return parsed.data;
  })
  .handler(async ({ data, context }) => {
    const { restaurantId, acteurId } = await monRestaurantGerant(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const cible = await employeDuRestaurant(supabaseAdmin, restaurantId, data.user_id);
    await enregistrerJournal(supabaseAdmin, {
      restaurant_id: restaurantId,
      user_id: null,
      acteur_id: acteurId,
      action: "employe_supprime",
      details: `${cible.nom_complet} (${cible.role}) retiré de l'équipe`,
    });
    await supabaseAdmin
      .from("profiles")
      .delete()
      .eq("user_id", data.user_id)
      .eq("restaurant_id", restaurantId);
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.user_id);
    if (error) throw new Error("Suppression impossible.");
    return { ok: true as const };
  });
