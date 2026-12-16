DROP FUNCTION IF EXISTS public.suivi_commandes(uuid[]);
CREATE FUNCTION public.suivi_commandes(_ids uuid[])
RETURNS TABLE(id uuid, restaurant_id uuid, numero bigint, numero_table integer, total_fdj integer, frais_livraison_fdj integer, mode_paiement text, statut_paiement text, statut text, type_commande text, created_at timestamptz, servie_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT c.id, c.restaurant_id, c.numero, c.numero_table, c.total_fdj, c.frais_livraison_fdj, c.mode_paiement, c.statut_paiement, c.statut, c.type_commande, c.created_at, c.servie_at
FROM public.commandes c WHERE c.id = ANY(_ids) AND cardinality(_ids) <= 50 AND c.created_at > now() - interval '2 days' ORDER BY c.numero DESC $$;
REVOKE EXECUTE ON FUNCTION public.suivi_commandes(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.suivi_commandes(uuid[]) TO anon, authenticated, service_role;