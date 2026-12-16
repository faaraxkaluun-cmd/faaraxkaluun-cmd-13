import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { slugifier } from "@/lib/abonnement";

const schema = z.object({
  nom_restaurant: z.string().trim().min(2, "Nom du restaurant trop court.").max(80),
  telephone: z.string().trim().max(20).optional().default(""),
  adresse: z.string().trim().max(160).optional().default(""),
  nom_complet: z.string().trim().min(2, "Votre nom est obligatoire.").max(80),
  email: z.string().trim().email("Adresse e-mail invalide.").max(160),
  mot_de_passe: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères.").max(72),
  redirection: z.string().url().max(300),
});

function createPublicFetch(supabaseKey: string): typeof fetch {
  const isOpaque =
    supabaseKey.startsWith("sb_publishable_") || supabaseKey.startsWith("sb_secret_");
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }
    if (isOpaque && headers.get("Authorization") === `Bearer ${supabaseKey}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

function formaterErreurCreation(message?: string): string {
  const m = (message ?? "").toLowerCase();
  if (m.includes("already")) return "Un compte existe déjà avec cette adresse e-mail.";
  if (m.includes("sending") || m.includes("smtp") || m.includes("email") || m.includes("mail")) {
    return "Envoi de l'e-mail de confirmation impossible : vérifiez les paramètres SMTP dans Supabase et la validation Brevo.";
  }
  if (m.includes("rate limit")) {
    return "Trop de tentatives d'envoi d'e-mail. Patientez quelques minutes.";
  }
  if (m.includes("api key") || m.includes("invalid key") || m.includes("jwt")) {
    return "Clé ou URL Supabase invalide : vérifiez que toutes les variables Vercel pointent vers le même projet Supabase.";
  }
  return message ? `Création du compte impossible : ${message}` : "Création du compte impossible.";
}

/** Inscription libre : crée le compte du gérant, son restaurant (en essai) et son profil admin. */
export const inscrireRestaurant = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const r = schema.safeParse(input);
    if (!r.success) throw new Error(r.error.issues[0]?.message ?? "Données invalides.");
    return r.data;
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Slug unique
    const base = slugifier(data.nom_restaurant) || "restaurant";
    let slug = base;
    for (let i = 2; i < 50; i++) {
      const { data: existe } = await supabaseAdmin
        .from("restaurants")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();
      if (!existe) break;
      slug = `${base}-${i}`;
    }

    // Inscription standard : envoie l'e-mail de confirmation au gérant (ou crée directement en mode démo).
    const supabaseUrl = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
    const supabaseKey =
      process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
    let createdUser: { id: string } | null = null;
    let confirmationRequise = false;
    if (supabaseUrl && supabaseKey && supabaseUrl.startsWith("http")) {
      const { createClient } = await import("@supabase/supabase-js");
      const publicClient = createClient(supabaseUrl, supabaseKey, {
        global: { fetch: createPublicFetch(supabaseKey) },
        auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      });
      const { data: cree, error } = await publicClient.auth.signUp({
        email: data.email.toLowerCase(),
        password: data.mot_de_passe,
        options: { emailRedirectTo: data.redirection, data: { nom_complet: data.nom_complet } },
      });
      if (!error && cree.user && (cree.user.identities?.length ?? 0) === 0) {
        throw new Error("Un compte existe déjà avec cette adresse e-mail.");
      }
      if (error || !cree.user) {
        throw new Error(formaterErreurCreation(error?.message));
      }
      createdUser = cree.user;
      confirmationRequise = !cree.session;
    } else {
      const { data: cree, error } = await supabaseAdmin.auth.admin.createUser({
        email: data.email.toLowerCase(),
        password: data.mot_de_passe,
        email_confirm: true,
        user_metadata: { nom_complet: data.nom_complet },
      });
      if (error || !cree.user) {
        throw new Error(formaterErreurCreation(error?.message));
      }
      createdUser = cree.user;
    }

    const cree = { user: createdUser };

    const { data: resto, error: e1 } = await supabaseAdmin
      .from("restaurants")
      .insert({
        nom: data.nom_restaurant,
        slug,
        telephone: data.telephone || null,
        adresse: data.adresse || null,
        statut_abonnement: "essai",
      })
      .select("id")
      .single();
    if (e1 || !resto) {
      await supabaseAdmin.auth.admin.deleteUser(cree.user.id);
      throw new Error("Le restaurant n'a pas pu être créé.");
    }

    const { error: e2 } = await supabaseAdmin.from("profiles").upsert(
      {
        user_id: cree.user.id,
        nom_complet: data.nom_complet,
        role: "ADMIN_RESTAURANT",
        restaurant_id: resto.id,
        actif: true,
      },
      { onConflict: "user_id" },
    );
    if (e2) {
      await supabaseAdmin.from("restaurants").delete().eq("id", resto.id);
      await supabaseAdmin.auth.admin.deleteUser(cree.user.id);
      throw new Error("Le compte n'a pas pu être enregistré.");
    }

    // Catégories de départ pour faciliter la prise en main.
    await supabaseAdmin.from("categories").insert(
      ["Entrées", "Plats", "Desserts", "Boissons"].map((nom, ordre) => ({
        nom,
        ordre,
        restaurant_id: resto.id,
      })),
    );

    return { ok: true as const, slug, confirmationRequise };
  });
