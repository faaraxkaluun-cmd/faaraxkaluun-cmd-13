import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const schema = z.object({
  commandeId: z.string().uuid("Identifiant de commande invalide."),
  mode: z.enum(["dmoney", "waafi", "cacpay", "sabapay", "eab", "bcipay"]),
  decision: z.enum(["paye", "echoue"]),
  reference: z.string().trim().max(80).nullable().optional(),
  telephone: z.string().trim().max(30).nullable().optional(),
});

/**
 * Validation sécurisée côté serveur (service_role) des paiements mobiles et bancaires
 * (D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay).
 * Vérifie le rôle du caissier/gérant et enregistre un reçu immuable sans simuler d'API opérateur.
 */
export const validerPaiementMobile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const r = schema.safeParse(input);
    if (!r.success) throw new Error(r.error.issues[0]?.message ?? "Données de paiement invalides.");
    return r.data;
  })
  .handler(async ({ data, context }) => {
    const url = process.env["SUPABASE_URL"];
    const serviceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
    if (!url || !serviceKey || !url.startsWith("http")) {
      return {
        ok: true as const,
        modeMock: true as const,
        paiement_verifie_at: new Date().toISOString(),
      };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: profil } = await supabaseAdmin
      .from("profiles")
      .select("role, restaurant_id, actif")
      .eq("user_id", context.userId)
      .maybeSingle();

    if (
      !profil ||
      !profil.actif ||
      !["SUPER_ADMIN", "ADMIN_RESTAURANT", "CAISSIER"].includes(profil.role)
    ) {
      throw new Error("Vous n'êtes pas autorisé à valider ce paiement.");
    }

    const { data: commande } = await supabaseAdmin
      .from("commandes")
      .select(
        "id, restaurant_id, numero, total_fdj, statut, statut_paiement, reference_paiement, telephone_paiement",
      )
      .eq("id", data.commandeId)
      .maybeSingle();

    if (!commande) {
      throw new Error("Commande introuvable.");
    }

    if (profil.role !== "SUPER_ADMIN" && commande.restaurant_id !== profil.restaurant_id) {
      throw new Error("Accès refusé pour cette commande.");
    }

    if (commande.statut === "annulee") {
      throw new Error("Impossible de valider le paiement d'une commande annulée.");
    }

    if (commande.statut_paiement === "paye") {
      throw new Error("Ce paiement est déjà confirmé et ne peut plus être modifié.");
    }

    const maintenant = new Date().toISOString();

    if (data.decision === "paye") {
      const refBrute = (data.reference ?? commande.reference_paiement ?? "").trim().toUpperCase();
      const reference =
        refBrute.length >= 4
          ? refBrute
          : `${data.mode.toUpperCase()}-${commande.numero}-${commande.id.slice(0, 8).toUpperCase()}`;

      const { error: erreurPaiement } = await supabaseAdmin.from("paiements").insert({
        commande_id: commande.id,
        restaurant_id: commande.restaurant_id,
        fournisseur: data.mode,
        reference,
        telephone: data.telephone ?? commande.telephone_paiement ?? null,
        montant_fdj: commande.total_fdj,
        statut: "reussi",
        message: "Vérifié manuellement côté serveur",
      });

      if (erreurPaiement) {
        if (erreurPaiement.code === "23505") {
          throw new Error("Ce code de transaction a déjà été utilisé pour une autre commande.");
        }
        throw new Error("Impossible d'enregistrer le reçu de paiement.");
      }
    }

    const { error: erreurCommande } = await supabaseAdmin
      .from("commandes")
      .update({
        statut_paiement: data.decision,
        mode_paiement: data.mode,
        paiement_verifie_at: maintenant,
      })
      .eq("id", commande.id);

    if (erreurCommande) {
      throw new Error("Mise à jour du paiement impossible.");
    }

    return {
      ok: true as const,
      modeMock: false as const,
      paiement_verifie_at: maintenant,
    };
  });
