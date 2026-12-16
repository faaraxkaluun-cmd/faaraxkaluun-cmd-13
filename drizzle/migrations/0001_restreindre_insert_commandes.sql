DROP POLICY IF EXISTS "commandes creation client" ON public.commandes;
CREATE POLICY "commandes creation client" ON public.commandes FOR INSERT TO public
WITH CHECK (
  statut = 'nouvelle' AND statut_paiement = 'en_attente'
  AND servie_at IS NULL AND paiement_verifie_at IS NULL
  AND total_fdj >= 0
  AND EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.statut_abonnement NOT IN ('suspendu','expire'))
);
DROP POLICY IF EXISTS "lignes creation client" ON public.lignes_commande;
CREATE POLICY "lignes creation client" ON public.lignes_commande FOR INSERT TO public
WITH CHECK (
  quantite > 0 AND prix_unitaire_fdj >= 0
  AND EXISTS (SELECT 1 FROM public.commandes c WHERE c.id = commande_id AND c.restaurant_id = lignes_commande.restaurant_id AND c.statut = 'nouvelle' AND c.created_at > now() - interval '15 minutes')
);