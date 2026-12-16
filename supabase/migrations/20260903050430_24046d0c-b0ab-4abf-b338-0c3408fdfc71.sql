ALTER TABLE public.commandes
  ADD COLUMN IF NOT EXISTS reference_paiement text,
  ADD COLUMN IF NOT EXISTS telephone_paiement text,
  ADD COLUMN IF NOT EXISTS paiement_verifie_at timestamp with time zone;

CREATE TABLE IF NOT EXISTS public.paiements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  commande_id uuid NOT NULL REFERENCES public.commandes(id) ON DELETE CASCADE,
  fournisseur text NOT NULL DEFAULT 'dmoney',
  reference text NOT NULL,
  telephone text,
  montant_fdj integer NOT NULL DEFAULT 0,
  statut text NOT NULL DEFAULT 'en_attente',
  message text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT ON public.paiements TO anon;
GRANT SELECT ON public.paiements TO authenticated;
GRANT ALL ON public.paiements TO service_role;

ALTER TABLE public.paiements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "paiements lisibles par tous" ON public.paiements;
CREATE POLICY "paiements lisibles par tous" ON public.paiements FOR SELECT USING (true);

CREATE UNIQUE INDEX IF NOT EXISTS paiements_reference_reussie_unique
  ON public.paiements (fournisseur, upper(reference))
  WHERE statut = 'reussi';

CREATE INDEX IF NOT EXISTS paiements_commande_id_idx ON public.paiements (commande_id);

ALTER PUBLICATION supabase_realtime ADD TABLE public.paiements;