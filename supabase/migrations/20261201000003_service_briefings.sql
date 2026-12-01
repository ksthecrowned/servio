-- Briefing de service (SPECS.md §8)
-- Canal manager → tout le staff : message court avant ou pendant le service.

CREATE TABLE service_briefings (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  branch_id     uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  content       text NOT NULL,
  sent_by       uuid REFERENCES profiles(id) ON DELETE SET NULL,
  sent_at       timestamptz DEFAULT now()
);

ALTER TABLE service_briefings ENABLE ROW LEVEL SECURITY;

-- Membres authentifiés : lecture de leurs propres briefings
CREATE POLICY "members_read_briefings"
  ON service_briefings FOR SELECT TO authenticated
  USING (
    restaurant_id IN (
      SELECT restaurant_id FROM restaurant_members WHERE user_id = auth.uid()
    )
  );

-- Membres authentifiés : envoi
CREATE POLICY "members_insert_briefings"
  ON service_briefings FOR INSERT TO authenticated
  WITH CHECK (
    restaurant_id IN (
      SELECT restaurant_id FROM restaurant_members WHERE user_id = auth.uid()
    )
  );
