CREATE POLICY "photos plats ajout" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'plats' AND (public.is_super_admin() OR (storage.foldername(name))[1] = public.get_auth_restaurant_id()::text));
CREATE POLICY "photos plats modif" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'plats' AND (public.is_super_admin() OR (storage.foldername(name))[1] = public.get_auth_restaurant_id()::text));
CREATE POLICY "photos plats suppr" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'plats' AND (public.is_super_admin() OR (storage.foldername(name))[1] = public.get_auth_restaurant_id()::text));