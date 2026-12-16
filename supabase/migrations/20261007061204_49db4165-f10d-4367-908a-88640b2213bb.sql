ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS photo_url text,
  ADD COLUMN IF NOT EXISTS horaires text,
  ADD COLUMN IF NOT EXISTS boutique_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS livraison_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS frais_livraison_fdj integer NOT NULL DEFAULT 0;

ALTER TABLE public.commandes
  ADD COLUMN IF NOT EXISTS type_commande text NOT NULL DEFAULT 'sur_place',
  ADD COLUMN IF NOT EXISTS nom_client text,
  ADD COLUMN IF NOT EXISTS telephone_client text,
  ADD COLUMN IF NOT EXISTS adresse_livraison text,
  ADD COLUMN IF NOT EXISTS frais_livraison_fdj integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.valider_commande_en_ligne() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.restaurants;
BEGIN
  IF NEW.type_commande NOT IN ('sur_place','retrait','livraison') THEN
    RAISE EXCEPTION 'Type de commande invalide.';
  END IF;
  IF NEW.type_commande IN ('retrait','livraison') THEN
    SELECT * INTO r FROM public.restaurants WHERE id = NEW.restaurant_id;
    IF NOT r.boutique_active THEN RAISE EXCEPTION 'Cette boutique est fermée pour le moment.'; END IF;
    IF NEW.telephone_client IS NULL OR length(trim(NEW.telephone_client)) < 8 THEN
      RAISE EXCEPTION 'Téléphone obligatoire.';
    END IF;
    IF NEW.type_commande = 'livraison' THEN
      IF NOT r.livraison_active THEN RAISE EXCEPTION 'La livraison n''est pas proposée par ce restaurant.'; END IF;
      IF NEW.adresse_livraison IS NULL OR length(trim(NEW.adresse_livraison)) < 4 THEN
        RAISE EXCEPTION 'Adresse de livraison obligatoire.';
      END IF;
      NEW.frais_livraison_fdj := r.frais_livraison_fdj;
    ELSE
      NEW.frais_livraison_fdj := 0;
    END IF;
    NEW.numero_table := 0;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.valider_commande_en_ligne() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_valider_commande_en_ligne ON public.commandes;
CREATE TRIGGER trg_valider_commande_en_ligne BEFORE INSERT ON public.commandes FOR EACH ROW EXECUTE FUNCTION public.valider_commande_en_ligne();