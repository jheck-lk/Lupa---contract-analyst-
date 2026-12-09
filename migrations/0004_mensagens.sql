-- Mensagens do formulário de contato. Apagadas depois de 1 ano.
CREATE TABLE mensagens (
  id INTEGER PRIMARY KEY,
  quando TEXT NOT NULL DEFAULT (datetime('now')),
  usuario_id INTEGER,
  email TEXT,
  assunto TEXT,
  texto TEXT NOT NULL
);
CREATE INDEX idx_mensagens_quando ON mensagens (quando);
