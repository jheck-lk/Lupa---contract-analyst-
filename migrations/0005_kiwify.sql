-- Compras feitas na Kiwify com um e-mail que ainda não tem conta na Lupa.
-- Entram no saldo assim que alguém cria a conta com esse e-mail.
CREATE TABLE creditos_pendentes (
  pagamento_id TEXT PRIMARY KEY,
  email_normal TEXT NOT NULL,
  produto TEXT NOT NULL,
  creditos INTEGER NOT NULL,
  valor_centavos INTEGER NOT NULL,
  assinatura_id TEXT,
  quando TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_pendentes_email ON creditos_pendentes (email_normal);
