// Pagamentos pela Kiwify. A venda acontece na página de pagamento da própria Kiwify (um link por plano)
// e a Kiwify avisa o site por webhook. A pessoa é achada pelo e-mail usado na compra: se ainda não
// existir conta com esse e-mail, as análises ficam guardadas e entram quando a conta for criada.
//
// Variáveis (texto comum, não precisam ser segredo): KIWIFY_LINK_AVULSA, KIWIFY_LINK_PACOTE, KIWIFY_LINK_MENSAL.
// Segredo: KIWIFY_TOKEN, o token mostrado ao criar o webhook na Kiwify.
// Opcional: KIWIFY_PRODUTOS="id-do-produto:avulsa,id:pacote,id:mensal" (sem isso, o plano é reconhecido pelo nome).
//
// Segurança: a Kiwify assina cada aviso com HMAC-SHA1 do corpo, usando o token, no parâmetro ?signature=.
// Aviso sem assinatura certa é recusado.
import { PRODUTOS } from "./produtos.js";
import { creditar } from "./pagamento.js";
import { normalizarEmail } from "./senha.js";

const LINKS = { avulsa: "KIWIFY_LINK_AVULSA", pacote: "KIWIFY_LINK_PACOTE", mensal: "KIWIFY_LINK_MENSAL" };
export const linkKiwify = (env, produto) => String(env[LINKS[produto]] || "").trim();
export const kiwifyConfigurado = env => Object.keys(LINKS).some(p => linkKiwify(env, p));

// Link de pagamento com o e-mail da conta já preenchido (se a Kiwify aceitar; senão é ignorado).
export function linkDeCompraKiwify(env, produto, email) {
  const u = new URL(linkKiwify(env, produto));
  u.searchParams.set("email", email);
  return u.toString();
}

export async function avisoKiwifyAutentico(env, corpo, assinatura) {
  if (!env.KIWIFY_TOKEN || !assinatura) return false;
  const chave = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.KIWIFY_TOKEN), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const calc = [...new Uint8Array(await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(corpo)))].map(b => b.toString(16).padStart(2, "0")).join("");
  const a = String(assinatura).toLowerCase();
  return a.length === calc.length && [...a].reduce((d, c, i) => d | (c.charCodeAt(0) ^ calc.charCodeAt(i)), 0) === 0;
}

// Qual plano da Lupa é este produto da Kiwify: pela lista KIWIFY_PRODUTOS ou pelo nome do produto.
export function planoDoProduto(env, produto = {}, ehAssinatura = false) {
  const id = String(produto.product_id || produto.id || "");
  for (const par of String(env.KIWIFY_PRODUTOS || "").split(",")) {
    const [k, v] = par.split(":").map(x => x.trim());
    if (k && k === id && PRODUTOS[v]) return v;
  }
  if (ehAssinatura) return "mensal";
  const nome = String(produto.product_name || produto.name || "").toLowerCase();
  if (/mensal|assinatura|plano/.test(nome)) return "mensal";
  if (/pacote|5 an/.test(nome)) return "pacote";
  if (/avulsa|1 an/.test(nome)) return "avulsa";
  return null;
}

// Processa um aviso já conferido. Devolve o que mudou (para teste) ou null.
export async function processarAvisoKiwify(env, a) {
  const db = env.DB;
  const evento = String(a.webhook_event_type || "");
  const status = String(a.order_status || "");
  const pedido = String(a.order_id || "");
  const email = String(a.Customer?.email || "").trim();
  const assinatura = a.subscription_id || a.Subscription?.id || null;
  if (!email) return null;
  const normal = normalizarEmail(email);
  const u = await db.prepare("SELECT id FROM usuarios WHERE email_normal = ?").bind(normal).first();

  if (evento === "subscription_canceled" || evento === "subscription_cancelled" || /cancel/.test(String(a.Subscription?.status || ""))) {
    if (!u) return null;
    await db.prepare("UPDATE usuarios SET assinatura_status = 'cancelled' WHERE id = ?").bind(u.id).run();
    return { assinatura: "cancelled" };
  }

  if (!pedido) return null;
  const plano = planoDoProduto(env, a.Product, Boolean(assinatura));
  const p = PRODUTOS[plano];
  if (!p) return null;

  if (status === "refunded" || status === "chargedback" || evento === "order_refunded" || evento === "chargeback") {
    // Devolução: tira as análises dessa compra (sem deixar o saldo negativo), uma vez só.
    if (!u) {
      await db.prepare("DELETE FROM creditos_pendentes WHERE pagamento_id = ?").bind(`kw:${pedido}`).run();
      return { estornado: true };
    }
    const r = await db.prepare("INSERT OR IGNORE INTO compras (usuario_id, pagamento_id, produto, creditos, valor_centavos) VALUES (?, ?, ?, ?, ?)")
      .bind(u.id, `kw-estorno:${pedido}`, plano, -p.creditos, 0).run();
    if (!r.meta.changes) return { repetido: true };
    await db.prepare("UPDATE usuarios SET creditos = MAX(0, creditos - ?) WHERE id = ?").bind(p.creditos, u.id).run();
    return { estornado: p.creditos };
  }

  if (status !== "paid" && evento !== "order_approved" && evento !== "subscription_renewed") return null;
  if (status && status !== "paid") return null;
  const centavos = Number(a.Commissions?.charge_amount) || p.centavos;

  if (!u) {
    // Ainda não tem conta com esse e-mail: guarda e entrega quando a conta existir.
    await db.prepare("INSERT OR IGNORE INTO creditos_pendentes (email_normal, pagamento_id, produto, creditos, valor_centavos, assinatura_id) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(normal, `kw:${pedido}`, plano, p.creditos, centavos, assinatura ? `kw:${assinatura}` : null).run();
    return { pendente: p.creditos };
  }
  if (assinatura) await db.prepare("UPDATE usuarios SET assinatura_id = ?, assinatura_status = 'authorized' WHERE id = ?").bind(`kw:${assinatura}`, u.id).run();
  return creditar(db, u.id, `kw:${pedido}`, plano, p.creditos, centavos);
}

// Entrega o que foi comprado antes de a conta existir (chamado ao carregar os dados da pessoa).
export async function resgatarPendentes(env, uid, email) {
  const db = env.DB, normal = normalizarEmail(email);
  const { results } = await db.prepare("SELECT * FROM creditos_pendentes WHERE email_normal = ?").bind(normal).all();
  for (const c of results || []) {
    await creditar(db, uid, c.pagamento_id, c.produto, c.creditos, c.valor_centavos);
    if (c.assinatura_id) await db.prepare("UPDATE usuarios SET assinatura_id = ?, assinatura_status = 'authorized' WHERE id = ?").bind(c.assinatura_id, uid).run();
    await db.prepare("DELETE FROM creditos_pendentes WHERE pagamento_id = ?").bind(c.pagamento_id).run();
  }
  return (results || []).length;
}
