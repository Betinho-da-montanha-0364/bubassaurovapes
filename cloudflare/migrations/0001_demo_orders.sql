CREATE TABLE IF NOT EXISTS demo_orders (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  payment TEXT NOT NULL CHECK (payment IN ('Pix', 'Cartão de débito')),
  region TEXT NOT NULL CHECK (region IN ('Centro-Oeste', 'Sudeste', 'Sul')),
  shipping_cents INTEGER NOT NULL CHECK (shipping_cents = 1599),
  total_cents INTEGER NOT NULL CHECK (total_cents > shipping_cents),
  items_json TEXT NOT NULL CHECK (json_valid(items_json)),
  request_json TEXT NOT NULL CHECK (json_valid(request_json))
) STRICT;
