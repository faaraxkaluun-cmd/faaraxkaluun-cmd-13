-- 1. Colonnes supplémentaires sur commandes & restaurants
ALTER TABLE public.commandes
  ADD COLUMN IF NOT EXISTS montant_paye_fdj integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS code_promo_utilise text,
  ADD COLUMN IF NOT EXISTS remise_fdj integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS fidelite_utilisee boolean NOT NULL DEFAULT false;

ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS fidelite_active boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS fidelite_seuil_commandes integer NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS fidelite_type_remise text NOT NULL DEFAULT 'pourcentage',
  ADD COLUMN IF NOT EXISTS fidelite_valeur_remise integer NOT NULL DEFAULT 10;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'restaurants_fidelite_type_check'
  ) THEN
    ALTER TABLE public.restaurants
      ADD CONSTRAINT restaurants_fidelite_type_check
      CHECK (fidelite_type_remise IN ('pourcentage', 'montant_fixe'));
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'restaurants_fidelite_seuil_check'
  ) THEN
    ALTER TABLE public.restaurants
      ADD CONSTRAINT restaurants_fidelite_seuil_check
      CHECK (fidelite_seuil_commandes >= 1);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'restaurants_fidelite_valeur_check'
  ) THEN
    ALTER TABLE public.restaurants
      ADD CONSTRAINT restaurants_fidelite_valeur_check
      CHECK (fidelite_valeur_remise >= 0);
  END IF;
END $$;

-- 2. Table paiements_addition (Division de l'addition / paiements partiels)
CREATE TABLE IF NOT EXISTS public.paiements_addition (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  commande_id uuid NOT NULL REFERENCES public.commandes(id) ON DELETE CASCADE,
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  montant_fdj integer NOT NULL CHECK (montant_fdj > 0),
  mode_paiement text NOT NULL CHECK (mode_paiement IN ('dmoney', 'waafi', 'especes')),
  reference text,
  payeur_label text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_paiements_addition_commande
  ON public.paiements_addition (commande_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_paiements_addition_restaurant_date
  ON public.paiements_addition (restaurant_id, created_at DESC);

ALTER TABLE public.paiements_addition ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "paiements_addition lecture restaurant" ON public.paiements_addition;
CREATE POLICY "paiements_addition lecture restaurant"
  ON public.paiements_addition
  FOR SELECT
  TO authenticated
  USING (
    restaurant_id = public.get_auth_restaurant_id()
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "paiements_addition insertion caisse" ON public.paiements_addition;
CREATE POLICY "paiements_addition insertion caisse"
  ON public.paiements_addition
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (
      restaurant_id = public.get_auth_restaurant_id()
      AND (
        public.has_role('ADMIN_RESTAURANT')
        OR public.has_role('CAISSIER')
      )
    )
    OR public.is_super_admin()
  );

GRANT SELECT, INSERT ON public.paiements_addition TO authenticated;
GRANT ALL ON public.paiements_addition TO service_role;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'paiements_addition'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.paiements_addition;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.maj_montant_paye_commande()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  somme_paye integer;
  total_cmd integer;
BEGIN
  SELECT COALESCE(SUM(montant_fdj), 0) INTO somme_paye
  FROM public.paiements_addition
  WHERE commande_id = NEW.commande_id;

  SELECT total_fdj INTO total_cmd
  FROM public.commandes
  WHERE id = NEW.commande_id;

  IF total_cmd IS NOT NULL THEN
    UPDATE public.commandes
    SET
      montant_paye_fdj = somme_paye,
      statut_paiement = CASE WHEN somme_paye >= total_cmd THEN 'paye' ELSE statut_paiement END,
      paiement_verifie_at = CASE
        WHEN somme_paye >= total_cmd THEN COALESCE(paiement_verifie_at, now())
        ELSE paiement_verifie_at
      END
    WHERE id = NEW.commande_id;
  END IF;

  RETURN NEW;
END $$;

REVOKE EXECUTE ON FUNCTION public.maj_montant_paye_commande() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_maj_montant_paye_commande ON public.paiements_addition;
CREATE TRIGGER trg_maj_montant_paye_commande
  AFTER INSERT ON public.paiements_addition
  FOR EACH ROW
  EXECUTE FUNCTION public.maj_montant_paye_commande();

-- 3. Table codes_promo
CREATE TABLE IF NOT EXISTS public.codes_promo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  code text NOT NULL,
  type_remise text NOT NULL CHECK (type_remise IN ('pourcentage', 'montant_fixe')),
  valeur_remise integer NOT NULL CHECK (valeur_remise > 0),
  minimum_commande_fdj integer NOT NULL DEFAULT 0 CHECK (minimum_commande_fdj >= 0),
  date_fin date,
  max_utilisations integer CHECK (max_utilisations IS NULL OR max_utilisations > 0),
  utilisations_actuelles integer NOT NULL DEFAULT 0 CHECK (utilisations_actuelles >= 0),
  actif boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_codes_promo_restaurant_code
  ON public.codes_promo (restaurant_id, UPPER(TRIM(code)));

ALTER TABLE public.codes_promo ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "codes_promo gestion restaurant" ON public.codes_promo;
CREATE POLICY "codes_promo gestion restaurant"
  ON public.codes_promo
  FOR ALL
  TO authenticated
  USING (
    (
      restaurant_id = public.get_auth_restaurant_id()
      AND public.has_role('ADMIN_RESTAURANT')
    )
    OR public.is_super_admin()
  )
  WITH CHECK (
    (
      restaurant_id = public.get_auth_restaurant_id()
      AND public.has_role('ADMIN_RESTAURANT')
    )
    OR public.is_super_admin()
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.codes_promo TO authenticated;
GRANT ALL ON public.codes_promo TO service_role;

-- 4. Table fidelite_clients
CREATE TABLE IF NOT EXISTS public.fidelite_clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  telephone text NOT NULL,
  nb_commandes integer NOT NULL DEFAULT 0 CHECK (nb_commandes >= 0),
  total_depense_fdj integer NOT NULL DEFAULT 0 CHECK (total_depense_fdj >= 0),
  recompenses_disponibles integer NOT NULL DEFAULT 0 CHECK (recompenses_disponibles >= 0),
  recompenses_utilisees integer NOT NULL DEFAULT 0 CHECK (recompenses_utilisees >= 0),
  derniere_commande_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_fidelite_clients_restaurant_tel
  ON public.fidelite_clients (restaurant_id, telephone);

ALTER TABLE public.fidelite_clients ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "fidelite_clients lecture restaurant" ON public.fidelite_clients;
CREATE POLICY "fidelite_clients lecture restaurant"
  ON public.fidelite_clients
  FOR SELECT
  TO authenticated
  USING (
    restaurant_id = public.get_auth_restaurant_id()
    OR public.is_super_admin()
  );

GRANT SELECT ON public.fidelite_clients TO authenticated;
GRANT ALL ON public.fidelite_clients TO service_role;

DROP TRIGGER IF EXISTS fidelite_clients_touch ON public.fidelite_clients;
CREATE TRIGGER fidelite_clients_touch
  BEFORE UPDATE ON public.fidelite_clients
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_updated_at();

-- 5. Fonctions RPC publiques pour /r/$slug : valider_code_promo & consulter_fidelite_client
CREATE OR REPLACE FUNCTION public.valider_code_promo(
  p_restaurant_id uuid,
  p_code text,
  p_sous_total integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  promo public.codes_promo;
  code_norm text;
  sous_total_safe integer;
  remise integer;
BEGIN
  code_norm := UPPER(TRIM(COALESCE(p_code, '')));
  sous_total_safe := GREATEST(0, COALESCE(p_sous_total, 0));

  IF code_norm = '' THEN
    RETURN jsonb_build_object(
      'valide', false,
      'message', 'Veuillez saisir un code promo.',
      'remise_fdj', 0
    );
  END IF;

  SELECT * INTO promo
  FROM public.codes_promo
  WHERE restaurant_id = p_restaurant_id
    AND UPPER(TRIM(code)) = code_norm
    AND actif = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'valide', false,
      'message', 'Code promo invalide ou inactif.',
      'remise_fdj', 0
    );
  END IF;

  IF promo.date_fin IS NOT NULL AND promo.date_fin < CURRENT_DATE THEN
    RETURN jsonb_build_object(
      'valide', false,
      'message', 'Ce code promo est expiré.',
      'remise_fdj', 0
    );
  END IF;

  IF promo.max_utilisations IS NOT NULL AND promo.utilisations_actuelles >= promo.max_utilisations THEN
    RETURN jsonb_build_object(
      'valide', false,
      'message', 'Ce code promo a atteint sa limite d''utilisation.',
      'remise_fdj', 0
    );
  END IF;

  IF sous_total_safe < promo.minimum_commande_fdj THEN
    RETURN jsonb_build_object(
      'valide', false,
      'message', format('Minimum de commande requis : %s FDJ.', promo.minimum_commande_fdj),
      'remise_fdj', 0
    );
  END IF;

  IF promo.type_remise = 'pourcentage' THEN
    remise := LEAST(sous_total_safe, ROUND((sous_total_safe * LEAST(100, promo.valeur_remise))::numeric / 100.0)::integer);
  ELSE
    remise := LEAST(sous_total_safe, promo.valeur_remise);
  END IF;

  RETURN jsonb_build_object(
    'valide', true,
    'message', 'Code promo appliqué.',
    'code', UPPER(TRIM(promo.code)),
    'type_remise', promo.type_remise,
    'valeur_remise', promo.valeur_remise,
    'remise_fdj', remise
  );
END $$;

GRANT EXECUTE ON FUNCTION public.valider_code_promo(uuid, text, integer) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.consulter_fidelite_client(
  p_restaurant_id uuid,
  p_telephone text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r public.restaurants;
  fc public.fidelite_clients;
  tel_norm text;
  seuil integer;
  nb integer;
  recompenses integer;
BEGIN
  tel_norm := regexp_replace(COALESCE(p_telephone, ''), '[^0-9+]', '', 'g');

  SELECT * INTO r
  FROM public.restaurants
  WHERE id = p_restaurant_id
  LIMIT 1;

  IF NOT FOUND OR NOT r.fidelite_active THEN
    RETURN jsonb_build_object(
      'active', false,
      'telephone', tel_norm,
      'nb_commandes', 0,
      'total_depense_fdj', 0,
      'seuil_commandes', COALESCE(r.fidelite_seuil_commandes, 5),
      'type_remise', COALESCE(r.fidelite_type_remise, 'pourcentage'),
      'valeur_remise', COALESCE(r.fidelite_valeur_remise, 10),
      'recompenses_disponibles', 0,
      'progression', 0
    );
  END IF;

  seuil := GREATEST(1, r.fidelite_seuil_commandes);

  SELECT * INTO fc
  FROM public.fidelite_clients
  WHERE restaurant_id = p_restaurant_id
    AND telephone = tel_norm
  LIMIT 1;

  nb := COALESCE(fc.nb_commandes, 0);
  recompenses := COALESCE(fc.recompenses_disponibles, 0);

  RETURN jsonb_build_object(
    'active', true,
    'telephone', tel_norm,
    'nb_commandes', nb,
    'total_depense_fdj', COALESCE(fc.total_depense_fdj, 0),
    'seuil_commandes', seuil,
    'type_remise', r.fidelite_type_remise,
    'valeur_remise', r.fidelite_valeur_remise,
    'recompenses_disponibles', recompenses,
    'progression', CASE WHEN recompenses > 0 THEN seuil ELSE (nb % seuil) END
  );
END $$;

GRANT EXECUTE ON FUNCTION public.consulter_fidelite_client(uuid, text) TO anon, authenticated;

-- 6. Trigger après insertion de commande : incrémenter code promo et fidélité client
CREATE OR REPLACE FUNCTION public.traiter_promo_et_fidelite_commande()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r public.restaurants;
  tel_norm text;
  seuil integer;
  nouv_nb integer;
  recomp_gagnee integer;
  recomp_conso integer;
BEGIN
  IF NEW.code_promo_utilise IS NOT NULL AND TRIM(NEW.code_promo_utilise) <> '' THEN
    UPDATE public.codes_promo
    SET utilisations_actuelles = utilisations_actuelles + 1
    WHERE restaurant_id = NEW.restaurant_id
      AND UPPER(TRIM(code)) = UPPER(TRIM(NEW.code_promo_utilise));
  END IF;

  tel_norm := regexp_replace(COALESCE(NEW.telephone_client, ''), '[^0-9+]', '', 'g');
  IF length(tel_norm) >= 6 THEN
    SELECT * INTO r FROM public.restaurants WHERE id = NEW.restaurant_id LIMIT 1;
    IF FOUND AND r.fidelite_active THEN
      seuil := GREATEST(1, r.fidelite_seuil_commandes);

      INSERT INTO public.fidelite_clients (
        restaurant_id,
        telephone,
        nb_commandes,
        total_depense_fdj,
        recompenses_disponibles,
        recompenses_utilisees,
        derniere_commande_at
      )
      VALUES (
        NEW.restaurant_id,
        tel_norm,
        1,
        GREATEST(0, NEW.total_fdj),
        CASE WHEN 1 % seuil = 0 AND NOT NEW.fidelite_utilisee THEN 1 ELSE 0 END,
        0,
        now()
      )
      ON CONFLICT (restaurant_id, telephone)
      DO UPDATE SET
        recompenses_utilisees = public.fidelite_clients.recompenses_utilisees
          + CASE WHEN NEW.fidelite_utilisee AND public.fidelite_clients.recompenses_disponibles > 0 THEN 1 ELSE 0 END,
        recompenses_disponibles = GREATEST(
          0,
          public.fidelite_clients.recompenses_disponibles
            - CASE WHEN NEW.fidelite_utilisee AND public.fidelite_clients.recompenses_disponibles > 0 THEN 1 ELSE 0 END
        ) + CASE
          WHEN (public.fidelite_clients.nb_commandes + 1) % seuil = 0 AND NOT NEW.fidelite_utilisee THEN 1
          ELSE 0
        END,
        nb_commandes = public.fidelite_clients.nb_commandes + 1,
        total_depense_fdj = public.fidelite_clients.total_depense_fdj + GREATEST(0, NEW.total_fdj),
        derniere_commande_at = now();
    END IF;
  END IF;

  RETURN NEW;
END $$;

REVOKE EXECUTE ON FUNCTION public.traiter_promo_et_fidelite_commande() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_traiter_promo_et_fidelite_commande ON public.commandes;
CREATE TRIGGER trg_traiter_promo_et_fidelite_commande
  AFTER INSERT ON public.commandes
  FOR EACH ROW
  EXECUTE FUNCTION public.traiter_promo_et_fidelite_commande();
