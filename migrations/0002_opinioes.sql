-- Opinião de quem testou: "a análise ajudou?" e um comentário opcional. Nada do contrato.
-- Quando a conta é excluída, a opinião fica, mas sem ligação com a pessoa.
CREATE TABLE opinioes (
  id INTEGER PRIMARY KEY,
  quando TEXT NOT NULL DEFAULT (datetime('now')),
  usuario_id INTEGER,
  ajudou INTEGER NOT NULL,
  comentario TEXT
);
CREATE INDEX idx_opinioes_quando ON opinioes (quando);
