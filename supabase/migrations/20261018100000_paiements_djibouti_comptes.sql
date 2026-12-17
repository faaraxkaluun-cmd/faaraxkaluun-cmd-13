-- Extension des moyens de paiement djiboutiens :
-- D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay et Espèces
-- + colonne comptes_paiement (jsonb) sur public.restaurants

ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS comptes_paiement jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Mise à jour de la contrainte CHECK sur public.commandes
ALTER TABLE public.commandes
  DROP CONSTRAINT IF EXISTS mode_paiement_valide;

ALTER TABLE public.commandes
  ADD CONSTRAINT mode_paiement_valide CHECK (
    mode_paiement IN ('dmoney', 'waafi', 'cacpay', 'sabapay', 'eab', 'bcipay', 'especes')
  );

-- Mise à jour de la contrainte CHECK sur public.paiements_addition
DO $$
DECLARE
  nom_contrainte text;
BEGIN
  SELECT c.conname INTO nom_contrainte
  FROM pg_constraint c
  JOIN pg_class t ON t.oid = c.conrelid
  JOIN pg_namespace n ON n.oid = t.relnamespace
  WHERE n.nspname = 'public'
    AND t.relname = 'paiements_addition'
    AND c.contype = 'c'
    AND pg_get_constraintdef(c.oid) ILIKE '%mode_paiement%';

  IF nom_contrainte IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.paiements_addition DROP CONSTRAINT %I', nom_contrainte);
  END IF;
END $$;

ALTER TABLE public.paiements_addition
  ADD CONSTRAINT paiements_addition_mode_paiement_valide CHECK (
    mode_paiement IN ('dmoney', 'waafi', 'cacpay', 'sabapay', 'eab', 'bcipay', 'especes')
  );
