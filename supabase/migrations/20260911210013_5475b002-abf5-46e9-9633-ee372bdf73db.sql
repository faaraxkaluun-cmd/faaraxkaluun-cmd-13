-- 1. Enum des rôles
CREATE TYPE public.app_role AS ENUM ('SUPER_ADMIN','ADMIN_RESTAURANT','SERVEUR','CUISINE','CAISSIER');

-- 2. Table restaurants
CREATE TABLE public.restaurants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom text NOT NULL,
  slug text NOT NULL UNIQUE,
  logo_url text,
  telephone text,
  adresse text,
  statut_abonnement text NOT NULL DEFAULT 'essai',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.restaurants TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.restaurants TO authenticated;
GRANT ALL ON public.restaurants TO service_role;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;

-- 3. Table profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  nom_complet text NOT NULL DEFAULT '',
  role public.app_role NOT NULL DEFAULT 'SERVEUR',
  restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE SET NULL,
  actif boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 4. Fonctions de sécurité
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = auth.uid() AND p.actif AND p.role = 'SUPER_ADMIN');
$$;

CREATE OR REPLACE FUNCTION public.get_auth_restaurant_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.restaurant_id FROM public.profiles p WHERE p.user_id = auth.uid() AND p.actif LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.has_role(_role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = auth.uid() AND p.actif AND p.role = _role);
$$;

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER restaurants_touch BEFORE UPDATE ON public.restaurants FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER profiles_touch BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 5. Policies restaurants / profiles
CREATE POLICY "restaurants lisibles publiquement" ON public.restaurants FOR SELECT USING (true);
CREATE POLICY "restaurants gérés par super admin" ON public.restaurants FOR ALL TO authenticated
  USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY "restaurant modifiable par son admin" ON public.restaurants FOR UPDATE TO authenticated
  USING (id = public.get_auth_restaurant_id() AND public.has_role('ADMIN_RESTAURANT'))
  WITH CHECK (id = public.get_auth_restaurant_id() AND public.has_role('ADMIN_RESTAURANT'));

CREATE POLICY "profil personnel lisible" ON public.profiles FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "profils du restaurant lisibles" ON public.profiles FOR SELECT TO authenticated
  USING (public.is_super_admin() OR (restaurant_id = public.get_auth_restaurant_id() AND public.has_role('ADMIN_RESTAURANT')));
CREATE POLICY "profils gérés par admin" ON public.profiles FOR ALL TO authenticated
  USING (public.is_super_admin() OR (restaurant_id = public.get_auth_restaurant_id() AND public.has_role('ADMIN_RESTAURANT')))
  WITH CHECK (public.is_super_admin() OR (restaurant_id = public.get_auth_restaurant_id() AND public.has_role('ADMIN_RESTAURANT')));

-- 6. Restaurant par défaut + rattachement des données existantes
INSERT INTO public.restaurants (nom, slug, statut_abonnement, adresse)
VALUES ('Chez Ber-Lula', 'chez-ber-lula', 'actif', 'Djibouti');

ALTER TABLE public.categories ADD COLUMN restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE;
ALTER TABLE public.plats ADD COLUMN restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE;
ALTER TABLE public.commandes ADD COLUMN restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE;
ALTER TABLE public.lignes_commande ADD COLUMN restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE;
ALTER TABLE public.paiements ADD COLUMN restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE;

UPDATE public.categories SET restaurant_id = (SELECT id FROM public.restaurants WHERE slug='chez-ber-lula');
UPDATE public.plats SET restaurant_id = (SELECT id FROM public.restaurants WHERE slug='chez-ber-lula');
UPDATE public.commandes SET restaurant_id = (SELECT id FROM public.restaurants WHERE slug='chez-ber-lula');
UPDATE public.lignes_commande SET restaurant_id = (SELECT id FROM public.restaurants WHERE slug='chez-ber-lula');
UPDATE public.paiements SET restaurant_id = (SELECT id FROM public.restaurants WHERE slug='chez-ber-lula');

ALTER TABLE public.categories ALTER COLUMN restaurant_id SET NOT NULL;
ALTER TABLE public.plats ALTER COLUMN restaurant_id SET NOT NULL;
ALTER TABLE public.commandes ALTER COLUMN restaurant_id SET NOT NULL;
ALTER TABLE public.lignes_commande ALTER COLUMN restaurant_id SET NOT NULL;
ALTER TABLE public.paiements ALTER COLUMN restaurant_id SET NOT NULL;

CREATE INDEX idx_categories_restaurant ON public.categories(restaurant_id);
CREATE INDEX idx_plats_restaurant ON public.plats(restaurant_id);
CREATE INDEX idx_commandes_restaurant ON public.commandes(restaurant_id);
CREATE INDEX idx_lignes_restaurant ON public.lignes_commande(restaurant_id);
CREATE INDEX idx_paiements_restaurant ON public.paiements(restaurant_id);
CREATE INDEX idx_profiles_restaurant ON public.profiles(restaurant_id);

-- 7. Remplacement des anciennes règles trop permissives
DROP POLICY IF EXISTS "categories lisibles par tous" ON public.categories;
DROP POLICY IF EXISTS "plats lisibles par tous" ON public.plats;
DROP POLICY IF EXISTS "plats maj par tous" ON public.plats;
DROP POLICY IF EXISTS "plats modifiables par tous" ON public.plats;
DROP POLICY IF EXISTS "plats supprimables par tous" ON public.plats;
DROP POLICY IF EXISTS "commandes creables par tous" ON public.commandes;
DROP POLICY IF EXISTS "commandes lisibles par tous" ON public.commandes;
DROP POLICY IF EXISTS "commandes modifiables par tous" ON public.commandes;
DROP POLICY IF EXISTS "lignes creables par tous" ON public.lignes_commande;
DROP POLICY IF EXISTS "lignes lisibles par tous" ON public.lignes_commande;
DROP POLICY IF EXISTS "paiements lisibles par tous" ON public.paiements;

-- Carte publique (lecture seule)
CREATE POLICY "carte publique categories" ON public.categories FOR SELECT USING (true);
CREATE POLICY "carte publique plats" ON public.plats FOR SELECT USING (true);

-- Gestion du menu réservée au personnel du restaurant
CREATE POLICY "categories gérées par le restaurant" ON public.categories FOR ALL TO authenticated
  USING (public.is_super_admin() OR restaurant_id = public.get_auth_restaurant_id())
  WITH CHECK (public.is_super_admin() OR restaurant_id = public.get_auth_restaurant_id());
CREATE POLICY "plats gérés par le restaurant" ON public.plats FOR ALL TO authenticated
  USING (public.is_super_admin() OR restaurant_id = public.get_auth_restaurant_id())
  WITH CHECK (public.is_super_admin() OR restaurant_id = public.get_auth_restaurant_id());

-- Commandes : création et suivi par le client au QR, gestion par le personnel
CREATE POLICY "commandes creation client" ON public.commandes FOR INSERT WITH CHECK (true);
CREATE POLICY "commandes suivi client" ON public.commandes FOR SELECT USING (true);
CREATE POLICY "commandes gérées par le restaurant" ON public.commandes FOR UPDATE TO authenticated
  USING (public.is_super_admin() OR restaurant_id = public.get_auth_restaurant_id())
  WITH CHECK (public.is_super_admin() OR restaurant_id = public.get_auth_restaurant_id());

CREATE POLICY "lignes creation client" ON public.lignes_commande FOR INSERT WITH CHECK (true);
CREATE POLICY "lignes suivi client" ON public.lignes_commande FOR SELECT USING (true);

CREATE POLICY "paiements lisibles par le restaurant" ON public.paiements FOR SELECT TO authenticated
  USING (public.is_super_admin() OR restaurant_id = public.get_auth_restaurant_id());
CREATE POLICY "paiements gérés par le restaurant" ON public.paiements FOR ALL TO authenticated
  USING (public.is_super_admin() OR restaurant_id = public.get_auth_restaurant_id())
  WITH CHECK (public.is_super_admin() OR restaurant_id = public.get_auth_restaurant_id());

GRANT SELECT ON public.categories TO anon;
GRANT SELECT ON public.plats TO anon;
GRANT SELECT, INSERT ON public.commandes TO anon;
GRANT SELECT, INSERT ON public.lignes_commande TO anon;