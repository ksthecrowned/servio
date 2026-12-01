-- Alerte "table scannée" (SPECS.md §5)
-- scanned_at : horodatage du premier scan QR de la session
-- greeted_at : renseigné quand le serveur clique "Table accueillie"

ALTER TABLE table_sessions
  ADD COLUMN scanned_at timestamptz,
  ADD COLUMN greeted_at timestamptz;

-- Rétroactivement, les sessions existantes héritent de opened_at
UPDATE table_sessions SET scanned_at = opened_at WHERE scanned_at IS NULL;
