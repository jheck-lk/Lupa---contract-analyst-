-- Contas. Guardamos só o necessário para o login e os créditos.
CREATE TABLE usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  google_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  nome TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now')),
  gratis_usada INTEGER NOT NULL DEFAULT 0,  -- 1 depois da primeira análise grátis
  creditos INTEGER NOT NULL DEFAULT 0       -- análises completas compradas e ainda não usadas
);

-- Registros de acesso exigidos pelo Marco Civil (data, hora, IP). Apagados depois de 6 meses.
-- Nunca guarda o texto do contrato nem a análise.
CREATE TABLE registros_acesso (
  quando TEXT NOT NULL DEFAULT (datetime('now')),
  ip TEXT,
  usuario_id INTEGER,
  rota TEXT NOT NULL
);
CREATE INDEX idx_registros_quando ON registros_acesso (quando);
