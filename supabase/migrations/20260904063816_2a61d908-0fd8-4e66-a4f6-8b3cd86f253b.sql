CREATE POLICY "plats modifiables par tous" ON public.plats FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "plats maj par tous" ON public.plats FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "plats supprimables par tous" ON public.plats FOR DELETE TO public USING (true);