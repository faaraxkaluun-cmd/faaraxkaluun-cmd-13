CREATE TABLE public.offres (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  titre text NOT NULL,
  description text,
  badge text NOT NULL DEFAULT 'Offre',
  date_debut date NOT NULL DEFAULT current_date,
  date_fin date NOT NULL,
  actif boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.offres TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.offres TO authenticated;
GRANT ALL ON public.offres TO service_role;
ALTER TABLE public.offres ENABLE ROW LEVEL SECURITY;
CREATE POLICY "offres actives publiques" ON public.offres FOR SELECT TO anon, authenticated USING (actif);
CREATE POLICY "offres gérées par le restaurant" ON public.offres FOR ALL TO authenticated
  USING (is_super_admin() OR (restaurant_id = get_auth_restaurant_id() AND has_role('ADMIN_RESTAURANT'::app_role)))
  WITH CHECK (is_super_admin() OR (restaurant_id = get_auth_restaurant_id() AND has_role('ADMIN_RESTAURANT'::app_role)));