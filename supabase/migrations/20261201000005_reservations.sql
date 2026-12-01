-- Réservations (SPECS.md §6)

CREATE TABLE reservations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id   uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  branch_id       uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  customer_name   text NOT NULL,
  customer_phone  text,
  party_size      smallint NOT NULL CHECK (party_size >= 1),
  reserved_at     timestamptz NOT NULL,
  notes           text,
  status          text NOT NULL DEFAULT 'confirmed'
                    CHECK (status IN ('pending','confirmed','seated','cancelled','no_show')),
  table_id        uuid REFERENCES restaurant_tables(id) ON DELETE SET NULL,
  created_by      uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;

-- Membres du restaurant (managers/owners)
CREATE POLICY "members_manage_reservations"
  ON reservations FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM restaurant_members rm
       WHERE rm.restaurant_id = reservations.restaurant_id
         AND rm.user_id = auth.uid()
    )
  );
