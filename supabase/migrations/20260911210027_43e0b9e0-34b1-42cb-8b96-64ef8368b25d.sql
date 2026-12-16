REVOKE EXECUTE ON FUNCTION public.is_super_admin() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.get_auth_restaurant_id() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.has_role(public.app_role) FROM anon, authenticated, public;