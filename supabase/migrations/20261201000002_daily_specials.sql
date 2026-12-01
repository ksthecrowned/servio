-- Plats du jour (SPECS.md §7)
-- Plats spéciaux pour le service en cours, expirent à minuit (valid_date).

CREATE TABLE daily_specials (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  branch_id     uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  name          text NOT NULL,
  description   text,
  price         integer NOT NULL CHECK (price >= 0),
  image_url     text,
  is_available  boolean NOT NULL DEFAULT true,
  valid_date    date NOT NULL DEFAULT current_date,
  created_by    uuid REFERENCES staff(id) ON DELETE SET NULL,
  created_at    timestamptz DEFAULT now()
);

ALTER TABLE daily_specials ENABLE ROW LEVEL SECURITY;

-- Lecture publique : uniquement les plats disponibles et valides aujourd'hui
CREATE POLICY "public_read_daily_specials"
  ON daily_specials FOR SELECT TO anon
  USING (is_available = true AND valid_date = current_date);

-- Membres authentifiés : lecture complète de leur restaurant
CREATE POLICY "members_read_daily_specials"
  ON daily_specials FOR SELECT TO authenticated
  USING (
    restaurant_id IN (
      SELECT restaurant_id FROM restaurant_members WHERE user_id = auth.uid()
    )
  );

-- Membres authentifiés : création
CREATE POLICY "members_insert_daily_specials"
  ON daily_specials FOR INSERT TO authenticated
  WITH CHECK (
    restaurant_id IN (
      SELECT restaurant_id FROM restaurant_members WHERE user_id = auth.uid()
    )
  );

-- Membres authentifiés : suppression
CREATE POLICY "members_delete_daily_specials"
  ON daily_specials FOR DELETE TO authenticated
  USING (
    restaurant_id IN (
      SELECT restaurant_id FROM restaurant_members WHERE user_id = auth.uid()
    )
  );
