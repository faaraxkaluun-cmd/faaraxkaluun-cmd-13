GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_auth_restaurant_id() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.has_role(public.app_role) TO authenticated, anon;