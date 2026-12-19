-- Grille tarifaire officielle Dalbo QR + demandes d'abonnement & validation Super Admin

ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS forfait text NOT NULL DEFAULT 'essai',
  ADD COLUMN IF NOT EXISTS cycle_abonnement text,
  ADD COLUMN IF NOT EXISTS abonnement_expire_le timestamptz;

ALTER TABLE public.restaurants
  DROP CONSTRAINT IF EXISTS restaurants_forfait_valide;
ALTER TABLE public.restaurants
  ADD CONSTRAINT restaurants_forfait_valide CHECK (forfait IN ('essai', 'essentiel', 'pro'));

ALTER TABLE public.restaurants
  DROP CONSTRAINT IF EXISTS restaurants_cycle_abonnement_valide;
ALTER TABLE public.restaurants
  ADD CONSTRAINT restaurants_cycle_abonnement_valide CHECK (
    cycle_abonnement IS NULL OR cycle_abonnement IN ('mensuel', 'annuel')
  );

-- Empêcher tout utilisateur non Super Admin de modifier les champs d'abonnement
CREATE OR REPLACE FUNCTION public.proteger_abonnement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (
    NEW.statut_abonnement IS DISTINCT FROM OLD.statut_abonnement
    OR NEW.forfait IS DISTINCT FROM OLD.forfait
    OR NEW.cycle_abonnement IS DISTINCT FROM OLD.cycle_abonnement
    OR NEW.abonnement_expire_le IS DISTINCT FROM OLD.abonnement_expire_le
    OR NEW.boutique_active IS DISTINCT FROM OLD.boutique_active
    OR NEW.slug IS DISTINCT FROM OLD.slug
  )
     AND NOT public.is_super_admin()
     AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Seul le super administrateur peut modifier ce paramètre.';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.proteger_abonnement() FROM PUBLIC, anon, authenticated;

-- Table des demandes de souscription / renouvellement envoyées par les gérants
CREATE TABLE IF NOT EXISTS public.demandes_abonnement (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  forfait text NOT NULL CHECK (forfait IN ('essentiel', 'pro')),
  cycle text NOT NULL CHECK (cycle IN ('mensuel', 'annuel')),
  montant_fdj integer NOT NULL CHECK (montant_fdj > 0),
  mode_paiement text NOT NULL CHECK (
    mode_paiement IN ('dmoney', 'waafi', 'cacpay', 'sabapay', 'eab', 'bcipay', 'especes')
  ),
  reference_paiement text,
  telephone_paiement text,
  statut text NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente', 'validee', 'refusee')),
  note_admin text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  traite_par uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  traite_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_demandes_abonnement_restaurant
  ON public.demandes_abonnement(restaurant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_demandes_abonnement_statut
  ON public.demandes_abonnement(statut, created_at DESC);

ALTER TABLE public.demandes_abonnement ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lecture demandes abonnement" ON public.demandes_abonnement;
CREATE POLICY "Lecture demandes abonnement"
  ON public.demandes_abonnement
  FOR SELECT
  TO authenticated
  USING (
    public.is_super_admin()
    OR restaurant_id = public.get_auth_restaurant_id()
  );

DROP POLICY IF EXISTS "Creation demande abonnement gerant" ON public.demandes_abonnement;
CREATE POLICY "Creation demande abonnement gerant"
  ON public.demandes_abonnement
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_super_admin()
    OR (
      restaurant_id = public.get_auth_restaurant_id()
      AND statut = 'en_attente'
      AND (created_by IS NULL OR created_by = auth.uid())
      AND (
        public.has_role('ADMIN_RESTAURANT')
        OR public.has_role('SUPER_ADMIN')
      )
    )
  );

DROP POLICY IF EXISTS "Modification demande abonnement super admin" ON public.demandes_abonnement;
CREATE POLICY "Modification demande abonnement super admin"
  ON public.demandes_abonnement
  FOR UPDATE
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Suppression demande abonnement super admin" ON public.demandes_abonnement;
CREATE POLICY "Suppression demande abonnement super admin"
  ON public.demandes_abonnement
  FOR DELETE
  TO authenticated
  USING (public.is_super_admin());

-- RPC de validation / refus en 1 clic côté Super Admin
CREATE OR REPLACE FUNCTION public.valider_demande_abonnement(
  p_demande_id uuid,
  p_decision text,
  p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_demande public.demandes_abonnement%ROWTYPE;
  v_expire_actuel timestamptz;
  v_nouvel_expire timestamptz;
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Accès réservé au super administrateur.';
  END IF;

  IF p_decision NOT IN ('validee', 'refusee') THEN
    RAISE EXCEPTION 'Décision invalide : %', p_decision;
  END IF;

  SELECT * INTO v_demande
  FROM public.demandes_abonnement
  WHERE id = p_demande_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Demande introuvable.';
  END IF;

  IF v_demande.statut <> 'en_attente' THEN
    RAISE EXCEPTION 'Cette demande a déjà été traitée.';
  END IF;

  UPDATE public.demandes_abonnement
  SET
    statut = p_decision,
    note_admin = NULLIF(btrim(COALESCE(p_note, '')), ''),
    traite_par = auth.uid(),
    traite_at = now()
  WHERE id = p_demande_id;

  IF p_decision = 'validee' THEN
    SELECT abonnement_expire_le INTO v_expire_actuel
    FROM public.restaurants
    WHERE id = v_demande.restaurant_id;

    v_nouvel_expire := GREATEST(COALESCE(v_expire_actuel, now()), now())
      + CASE WHEN v_demande.cycle = 'annuel' THEN interval '1 year' ELSE interval '30 days' END;

    UPDATE public.restaurants
    SET
      statut_abonnement = 'actif',
      forfait = v_demande.forfait,
      cycle_abonnement = v_demande.cycle,
      abonnement_expire_le = v_nouvel_expire,
      updated_at = now()
    WHERE id = v_demande.restaurant_id;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'statut', p_decision,
    'abonnement_expire_le', v_nouvel_expire
  );
END $$;

REVOKE EXECUTE ON FUNCTION public.valider_demande_abonnement(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.valider_demande_abonnement(uuid, text, text) TO authenticated;
