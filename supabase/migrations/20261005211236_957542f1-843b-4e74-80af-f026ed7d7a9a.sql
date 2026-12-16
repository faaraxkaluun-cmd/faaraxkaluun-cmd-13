CREATE OR REPLACE FUNCTION public.proteger_abonnement() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.statut_abonnement IS DISTINCT FROM OLD.statut_abonnement AND NOT public.is_super_admin() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Seul le super administrateur peut modifier l''abonnement.';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_proteger_abonnement ON public.restaurants;
CREATE TRIGGER trg_proteger_abonnement BEFORE UPDATE ON public.restaurants FOR EACH ROW EXECUTE FUNCTION public.proteger_abonnement();

CREATE OR REPLACE FUNCTION public.bloquer_commande_suspendu() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.restaurants WHERE id = NEW.restaurant_id AND statut_abonnement IN ('suspendu','expire')) THEN
    RAISE EXCEPTION 'Ce restaurant ne prend pas de commandes pour le moment.';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_bloquer_commande_suspendu ON public.commandes;
CREATE TRIGGER trg_bloquer_commande_suspendu BEFORE INSERT ON public.commandes FOR EACH ROW EXECUTE FUNCTION public.bloquer_commande_suspendu();