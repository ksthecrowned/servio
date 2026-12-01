-- Double mode de commande (SPECS.md §2)
-- Permet à un serveur de passer une commande au nom d'une table.

ALTER TABLE orders
  ADD COLUMN placed_by_staff_id uuid REFERENCES staff(id) ON DELETE SET NULL;

COMMENT ON COLUMN orders.placed_by_staff_id IS
  'Renseigné quand c''est le serveur (et non le client) qui a passé la commande.';
