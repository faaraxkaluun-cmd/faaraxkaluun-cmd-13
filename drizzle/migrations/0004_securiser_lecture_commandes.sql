DROP POLICY IF EXISTS "commandes suivi client" ON public.commandes;
DROP POLICY IF EXISTS "lignes suivi client" ON public.lignes_commande;
CREATE POLICY "commandes lisibles par le restaurant" ON public.commandes FOR SELECT TO authenticated
  USING (public.is_super_admin() OR restaurant_id = public.get_auth_restaurant_id());
CREATE POLICY "lignes lisibles par le restaurant" ON public.lignes_commande FOR SELECT TO authenticated
  USING (public.is_super_admin() OR restaurant_id = public.get_auth_restaurant_id());
CREATE OR REPLACE FUNCTION public.suivi_commandes(_ids uuid[])
RETURNS SETOF public.commandes
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT * FROM public.commandes WHERE id = ANY(_ids) AND cardinality(_ids) <= 50 ORDER BY numero DESC $$;
REVOKE ALL ON FUNCTION public.suivi_commandes(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.suivi_commandes(uuid[]) TO anon, authenticated;