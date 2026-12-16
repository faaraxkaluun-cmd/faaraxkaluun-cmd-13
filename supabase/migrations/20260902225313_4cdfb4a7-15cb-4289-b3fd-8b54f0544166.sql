CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom text NOT NULL,
  description text,
  ordre int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "categories lisibles par tous" ON public.categories FOR SELECT USING (true);

CREATE TABLE public.plats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  categorie_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  nom text NOT NULL,
  description text,
  prix_fdj integer NOT NULL DEFAULT 0,
  image_url text,
  disponible boolean NOT NULL DEFAULT true,
  ordre int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.plats TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.plats TO authenticated;
GRANT ALL ON public.plats TO service_role;
ALTER TABLE public.plats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "plats lisibles par tous" ON public.plats FOR SELECT USING (true);

CREATE TABLE public.commandes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_table integer NOT NULL,
  total_fdj integer NOT NULL DEFAULT 0,
  mode_paiement text NOT NULL DEFAULT 'especes',
  statut_paiement text NOT NULL DEFAULT 'en_attente',
  statut text NOT NULL DEFAULT 'nouvelle',
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  servie_at timestamptz,
  CONSTRAINT mode_paiement_valide CHECK (mode_paiement IN ('dmoney','waafi','especes')),
  CONSTRAINT statut_paiement_valide CHECK (statut_paiement IN ('en_attente','paye','echoue')),
  CONSTRAINT statut_valide CHECK (statut IN ('nouvelle','en_preparation','servie','annulee'))
);
GRANT SELECT, INSERT, UPDATE ON public.commandes TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.commandes TO authenticated;
GRANT ALL ON public.commandes TO service_role;
ALTER TABLE public.commandes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "commandes lisibles par tous" ON public.commandes FOR SELECT USING (true);
CREATE POLICY "commandes creables par tous" ON public.commandes FOR INSERT WITH CHECK (true);
CREATE POLICY "commandes modifiables par tous" ON public.commandes FOR UPDATE USING (true) WITH CHECK (true);

CREATE TABLE public.lignes_commande (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  commande_id uuid NOT NULL REFERENCES public.commandes(id) ON DELETE CASCADE,
  plat_id uuid REFERENCES public.plats(id) ON DELETE SET NULL,
  nom_plat text NOT NULL,
  quantite integer NOT NULL DEFAULT 1,
  prix_unitaire_fdj integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.lignes_commande TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lignes_commande TO authenticated;
GRANT ALL ON public.lignes_commande TO service_role;
ALTER TABLE public.lignes_commande ENABLE ROW LEVEL SECURITY;
CREATE POLICY "lignes lisibles par tous" ON public.lignes_commande FOR SELECT USING (true);
CREATE POLICY "lignes creables par tous" ON public.lignes_commande FOR INSERT WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.commandes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.lignes_commande;
ALTER TABLE public.commandes REPLICA IDENTITY FULL;

INSERT INTO public.categories (id, nom, description, ordre) VALUES
  ('11111111-1111-1111-1111-111111111101','Entrées','Pour bien commencer',1),
  ('11111111-1111-1111-1111-111111111102','Plats principaux','Spécialités de la maison',2),
  ('11111111-1111-1111-1111-111111111103','Grillades & Poissons','Du grill et de la mer Rouge',3),
  ('11111111-1111-1111-1111-111111111104','Desserts','Douceurs maison',4),
  ('11111111-1111-1111-1111-111111111105','Boissons','Fraîcheur et chaleur',5);

INSERT INTO public.plats (categorie_id, nom, description, prix_fdj, ordre) VALUES
  ('11111111-1111-1111-1111-111111111101','Sambousa viande','Croustillants farcis à la viande épicée (4 pièces)',600,1),
  ('11111111-1111-1111-1111-111111111101','Salade Djiboutienne','Tomates, oignons, citron vert et coriandre',500,2),
  ('11111111-1111-1111-1111-111111111101','Soupe de lentilles','Lentilles corail, cumin et pain frais',450,3),
  ('11111111-1111-1111-1111-111111111102','Skoudehkaris','Riz épicé au mouton, plat national',1800,1),
  ('11111111-1111-1111-1111-111111111102','Riz au poulet','Riz basmati parfumé et poulet mariné',1500,2),
  ('11111111-1111-1111-1111-111111111102','Maraq de chèvre','Ragoût mijoté aux épices et légumes',2000,3),
  ('11111111-1111-1111-1111-111111111102','Pâtes à la sauce viande','Recette afro-italienne de Djibouti',1200,4),
  ('11111111-1111-1111-1111-111111111103','Poisson Yemeni','Poisson entier au four, sauce épicée',2500,1),
  ('11111111-1111-1111-1111-111111111103','Brochettes de bœuf','Servies avec frites et salade',1700,2),
  ('11111111-1111-1111-1111-111111111103','Langouste grillée','Selon arrivage, beurre à l''ail',4500,3),
  ('11111111-1111-1111-1111-111111111104','Halwa','Confiserie traditionnelle à la cardamome',400,1),
  ('11111111-1111-1111-1111-111111111104','Salade de fruits','Mangue, papaye, banane',500,2),
  ('11111111-1111-1111-1111-111111111105','Thé Shaah','Thé aux épices et lait',200,1),
  ('11111111-1111-1111-1111-111111111105','Jus de mangue frais','Pressé minute',600,2),
  ('11111111-1111-1111-1111-111111111105','Eau minérale 1L','Bien fraîche',250,3),
  ('11111111-1111-1111-1111-111111111105','Café djiboutien','Café épicé au gingembre',300,4);

INSERT INTO public.commandes (numero_table, total_fdj, mode_paiement, statut_paiement, statut) VALUES
  (4, 2400, 'dmoney', 'paye', 'nouvelle'),
  (7, 1700, 'waafi', 'paye', 'en_preparation'),
  (2, 950, 'especes', 'en_attente', 'servie');