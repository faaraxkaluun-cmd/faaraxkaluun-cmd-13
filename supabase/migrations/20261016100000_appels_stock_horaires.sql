-- 1. Table appels_serveur (Appeler le serveur & Demander l'addition)
CREATE TABLE IF NOT EXISTS public.appels_serveur (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  numero_table integer NOT NULL CHECK (numero_table > 0),
  type text NOT NULL CHECK (type IN ('serveur', 'addition')),
  statut text NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente', 'traite')),
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  traite_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_appels_serveur_restaurant_statut
  ON public.appels_serveur (restaurant_id, statut, created_at ASC);

ALTER TABLE public.appels_serveur ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "appels creation client" ON public.appels_serveur;
CREATE POLICY "appels creation client"
  ON public.appels_serveur
  FOR INSERT
  TO public
  WITH CHECK (
    statut = 'en_attente'
    AND traite_at IS NULL
    AND numero_table > 0
    AND EXISTS (
      SELECT 1
      FROM public.restaurants r
      WHERE r.id = restaurant_id
        AND r.boutique_active = true
        AND r.statut_abonnement NOT IN ('suspendu', 'expire')
    )
  );

DROP POLICY IF EXISTS "appels lecture restaurant" ON public.appels_serveur;
CREATE POLICY "appels lecture restaurant"
  ON public.appels_serveur
  FOR SELECT
  TO authenticated
  USING (
    restaurant_id = public.get_auth_restaurant_id()
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "appels maj restaurant" ON public.appels_serveur;
CREATE POLICY "appels maj restaurant"
  ON public.appels_serveur
  FOR UPDATE
  TO authenticated
  USING (
    restaurant_id = public.get_auth_restaurant_id()
    OR public.is_super_admin()
  )
  WITH CHECK (
    restaurant_id = public.get_auth_restaurant_id()
    OR public.is_super_admin()
  );

GRANT INSERT ON public.appels_serveur TO anon;
GRANT SELECT, INSERT, UPDATE ON public.appels_serveur TO authenticated;
GRANT ALL ON public.appels_serveur TO service_role;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'appels_serveur'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.appels_serveur;
  END IF;
END $$;

-- 2. Stock en portions sur plats
ALTER TABLE public.plats
  ADD COLUMN IF NOT EXISTS stock_portions integer;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'plats_stock_portions_non_neg'
  ) THEN
    ALTER TABLE public.plats
      ADD CONSTRAINT plats_stock_portions_non_neg CHECK (stock_portions IS NULL OR stock_portions >= 0);
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.decrementer_stock_plat()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  nouveau_stock integer;
BEGIN
  IF NEW.plat_id IS NULL THEN
    RETURN NEW;
  END IF;

  UPDATE public.plats
  SET
    stock_portions = GREATEST(0, stock_portions - NEW.quantite),
    disponible = CASE
      WHEN GREATEST(0, stock_portions - NEW.quantite) = 0 THEN false
      ELSE disponible
    END
  WHERE id = NEW.plat_id
    AND stock_portions IS NOT NULL
  RETURNING stock_portions INTO nouveau_stock;

  RETURN NEW;
END $$;

REVOKE EXECUTE ON FUNCTION public.decrementer_stock_plat() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_decrementer_stock_plat ON public.lignes_commande;
CREATE TRIGGER trg_decrementer_stock_plat
  AFTER INSERT ON public.lignes_commande
  FOR EACH ROW
  EXECUTE FUNCTION public.decrementer_stock_plat();

-- 3. Horaires automatiques sur restaurants
ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS horaires_auto boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS heure_ouverture text DEFAULT '11:00',
  ADD COLUMN IF NOT EXISTS heure_fermeture text DEFAULT '23:00',
  ADD COLUMN IF NOT EXISTS jours_fermes integer[] NOT NULL DEFAULT '{}'::integer[];
