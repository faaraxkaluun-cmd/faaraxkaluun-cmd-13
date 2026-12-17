ALTER TABLE public.plats
  ADD COLUMN IF NOT EXISTS options_config jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.lignes_commande
  ADD COLUMN IF NOT EXISTS options_choisies jsonb NOT NULL DEFAULT '[]'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'plats_options_config_array'
  ) THEN
    ALTER TABLE public.plats
      ADD CONSTRAINT plats_options_config_array CHECK (jsonb_typeof(options_config) = 'array');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'lignes_commande_options_choisies_array'
  ) THEN
    ALTER TABLE public.lignes_commande
      ADD CONSTRAINT lignes_commande_options_choisies_array CHECK (jsonb_typeof(options_choisies) = 'array');
  END IF;
END $$;
