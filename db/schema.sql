CREATE TABLE IF NOT EXISTS contact_leads (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre TEXT NOT NULL,
  contacto TEXT NOT NULL,
  idea TEXT NOT NULL,
  archivo_key TEXT,
  archivo_nombre TEXT,
  archivo_tipo TEXT,
  archivo_tamano INTEGER,
  leido BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_leads_created_at
  ON contact_leads (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_contact_leads_leido_created_at
  ON contact_leads (leido, created_at DESC);
