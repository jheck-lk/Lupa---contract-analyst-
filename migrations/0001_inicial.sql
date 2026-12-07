-- Contas. Guardamos só o necessário para login, créditos e assinatura. Nunca contratos.
CREATE TABLE usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  email_normal TEXT NOT NULL UNIQUE,        -- e-mail sem maiúsculas, pontos e "+algo" do Gmail: uma conta grátis por pessoa
  nome TEXT,
  google_id TEXT UNIQUE,                    -- quando entra com Google
  senha_hash TEXT,                          -- quando entra com e-mail e senha (PBKDF2)
  email_confirmado INTEGER NOT NULL DEFAULT 0,
  sessao_versao INTEGER NOT NULL DEFAULT 1, -- muda ao trocar a senha: derruba as outras sessões
  aceitou_termos_em TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now')),
  gratis_usada INTEGER NOT NULL DEFAULT 0,
  creditos INTEGER NOT NULL DEFAULT 0,
  assinatura_id TEXT,                       -- id da assinatura no Mercado Pago
  assinatura_status TEXT                    -- authorized, paused, cancelled
);

-- Links de confirmação de e-mail e de nova senha. Guardamos só o hash do código.
CREATE TABLE tokens (
  hash TEXT PRIMARY KEY,
  usuario_id INTEGER NOT NULL,
  tipo TEXT NOT NULL,                       -- "confirmar" ou "senha"
  expira_em TEXT NOT NULL
);

-- Compras aprovadas. Ficam pelo prazo da lei fiscal, mesmo se a conta for excluída (sem ligação com a pessoa).
CREATE TABLE compras (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER,
  pagamento_id TEXT NOT NULL UNIQUE,        -- id no Mercado Pago (evita creditar duas vezes)
  produto TEXT NOT NULL,
  creditos INTEGER NOT NULL,
  valor_centavos INTEGER NOT NULL,
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_compras_usuario ON compras (usuario_id);

-- Registros de acesso exigidos pelo Marco Civil (data, hora, IP). Apagados depois de 6 meses.
CREATE TABLE registros_acesso (
  quando TEXT NOT NULL DEFAULT (datetime('now')),
  ip TEXT,
  usuario_id INTEGER,
  rota TEXT NOT NULL
);
CREATE INDEX idx_registros_quando ON registros_acesso (quando);
