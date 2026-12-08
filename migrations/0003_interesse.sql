-- Quem clicou num plano enquanto o pagamento ainda não estava ativo.
-- Serve para saber se vale ativar o pagamento e para avisar essas pessoas.
CREATE TABLE interesse (
  id INTEGER PRIMARY KEY,
  quando TEXT NOT NULL DEFAULT (datetime('now')),
  usuario_id INTEGER,
  produto TEXT NOT NULL
);
CREATE INDEX idx_interesse_quando ON interesse (quando);
