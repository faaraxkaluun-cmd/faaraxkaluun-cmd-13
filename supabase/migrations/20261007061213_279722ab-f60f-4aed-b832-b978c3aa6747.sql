CREATE OR REPLACE FUNCTION public.proteger_abonnement() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (NEW.statut_abonnement IS DISTINCT FROM OLD.statut_abonnement OR NEW.boutique_active IS DISTINCT FROM OLD.boutique_active OR NEW.slug IS DISTINCT FROM OLD.slug)
     AND NOT public.is_super_admin() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Seul le super administrateur peut modifier ce paramètre.';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.proteger_abonnement() FROM PUBLIC, anon, authenticated;