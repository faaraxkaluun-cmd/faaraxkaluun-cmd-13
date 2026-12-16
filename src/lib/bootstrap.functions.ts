import { createServerFn } from "@tanstack/react-start";

/** Indique si la plateforme n'a encore aucun compte (première installation). */
export const configurationRequise = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { count } = await supabaseAdmin
    .from("profiles")
    .select("id", { count: "exact", head: true });
  return { requise: (count ?? 0) === 0 };
});

type Entree = { nom_complet: string; email: string; mot_de_passe: string };

/** Crée le tout premier compte super administrateur. Refusé dès qu'un compte existe. */
export const creerPremierAdmin = createServerFn({ method: "POST" })
  .inputValidator((input: Entree) => {
    if (!input.email?.includes("@")) throw new Error("Adresse e-mail invalide.");
    if (!input.mot_de_passe || input.mot_de_passe.length < 8) {
      throw new Error("Le mot de passe doit contenir au moins 8 caractères.");
    }
    if (!input.nom_complet?.trim()) throw new Error("Le nom complet est obligatoire.");
    return input;
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { count } = await supabaseAdmin
      .from("profiles")
      .select("id", { count: "exact", head: true });
    if ((count ?? 0) > 0) throw new Error("La plateforme est déjà configurée.");

    const { data: cree, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email.trim().toLowerCase(),
      password: data.mot_de_passe,
      email_confirm: true,
      user_metadata: { nom_complet: data.nom_complet.trim() },
    });
    if (error || !cree.user) {
      throw new Error(error?.message ?? "Création du compte impossible.");
    }

    const { error: erreurProfil } = await supabaseAdmin.from("profiles").upsert(
      {
        user_id: cree.user.id,
        nom_complet: data.nom_complet.trim(),
        role: "SUPER_ADMIN",
        actif: true,
      },
      { onConflict: "user_id" },
    );
    if (erreurProfil) {
      await supabaseAdmin.auth.admin.deleteUser(cree.user.id);
      throw new Error("Le compte n'a pas pu être enregistré.");
    }
    return { ok: true as const };
  });
