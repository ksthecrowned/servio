-- Feedback post-paiement étendu (SPECS.md §3)
-- Nouvelles dimensions + lien session + auteur du service.

ALTER TABLE feedback
  ADD COLUMN ambiance           smallint CHECK (ambiance BETWEEN 1 AND 5),
  ADD COLUMN value_for_money    smallint CHECK (value_for_money BETWEEN 1 AND 5),
  ADD COLUMN would_recommend    boolean,
  ADD COLUMN improvement_text   text,
  ADD COLUMN served_by_staff_id uuid REFERENCES staff(id) ON DELETE SET NULL,
  ADD COLUMN table_session_id   uuid REFERENCES table_sessions(id) ON DELETE SET NULL;

-- Un seul feedback par session
CREATE UNIQUE INDEX feedback_session_unique
  ON feedback (table_session_id)
  WHERE table_session_id IS NOT NULL;

-- Politique lecture publique pour permettre au client de voir si son avis existe déjà
CREATE POLICY "public_read_own_session_feedback"
  ON feedback FOR SELECT TO anon
  USING (table_session_id IS NOT NULL);

-- Politique insertion publique (invité non authentifié)
CREATE POLICY "public_insert_session_feedback"
  ON feedback FOR INSERT TO anon
  WITH CHECK (table_session_id IS NOT NULL);
