// Pagamentos pelo Mercado Pago (Pix, cartão e boleto no Checkout Pro; assinatura mensal no cartão).
// Segredo necessário: MP_ACESSO (Access Token). Opcional: MP_WEBHOOK_SEGREDO (assinatura das notificações).
// TESTE PRIMEIRO com as credenciais de teste do Mercado Pago (painel de desenvolvedores) antes das reais.
//
// Regra de segurança: uma notificação nunca é tomada como verdade. Para cada aviso recebido, o servidor
// busca o pagamento direto na API do Mercado Pago, com a própria chave, e só então libera créditos.
import { PRODUTOS } from "./produtos.js";

const API = "https://api.mercadopago.com";
export const pagamentoConfigurado = env => Boolean(env.MP_ACESSO);

async function mp(env, metodo, caminho, corpo) {
  const r = await fetch(API + caminho, {
    method: metodo,
    headers: { "Authorization": `Bearer ${env.MP_ACESSO}`, "Content-Type": "application/json",
      ...(metodo === "POST" ? { "X-Idempotency-Key": crypto.randomUUID() } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined
  });
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Mercado Pago recusou (${r.status}).`);
  return dados;
}

// Compra avulsa ou pacote: cria a página de pagamento e devolve o link.
export async function criarCheckout(env, origem, usuario, produtoId) {
  const p = PRODUTOS[produtoId];
  const pref = await mp(env, "POST", "/checkout/preferences", {
    items: [{ id: produtoId, title: `Lupa de contratos: ${p.nome}`, quantity: 1, currency_id: "BRL", unit_price: p.centavos / 100 }],
    payer: { email: usuario.email },
    external_reference: `compra:${usuario.id}:${produtoId}`,
    back_urls: { success: `${origem}/conta/?pagamento=aprovado`, pending: `${origem}/conta/?pagamento=pendente`, failure: `${origem}/conta/?pagamento=recusado` },
    auto_return: "approved",
    notification_url: `${origem}/api/webhooks/mercadopago`,
    statement_descriptor: "LUPA CONTRATOS"
  });
  return pref.init_point;
}

// Assinatura mensal: o Mercado Pago cobra todo mês no cartão.
export async function criarAssinatura(env, origem, usuario) {
  const p = PRODUTOS.mensal;
  const a = await mp(env, "POST", "/preapproval", {
    reason: `Lupa de contratos: ${p.nome} (${p.creditos} análises por mês)`,
    external_reference: `assinatura:${usuario.id}`,
    payer_email: usuario.email,
    back_url: `${origem}/conta/?assinatura=ok`,
    auto_recurring: { frequency: 1, frequency_type: "months", transaction_amount: p.centavos / 100, currency_id: "BRL" },
    status: "pending"
  });
  return { id: a.id, link: a.init_point };
}

export const cancelarAssinatura = (env, id) => mp(env, "PUT", `/preapproval/${encodeURIComponent(id)}`, { status: "cancelled" });

// Confere a assinatura das notificações (x-signature), quando MP_WEBHOOK_SEGREDO estiver configurado.
export async function notificacaoAutentica(env, request, dataId) {
  if (!env.MP_WEBHOOK_SEGREDO) return true; // sem segredo, confiamos só na reconsulta à API (que acontece sempre)
  const assinatura = request.headers.get("x-signature") || "";
  const ts = assinatura.match(/ts=([^,]+)/)?.[1], v1 = assinatura.match(/v1=([^,]+)/)?.[1];
  if (!ts || !v1) return false;
  const manifesto = `id:${String(dataId).toLowerCase()};request-id:${request.headers.get("x-request-id") || ""};ts:${ts};`;
  const chave = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.MP_WEBHOOK_SEGREDO), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const calc = [...new Uint8Array(await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(manifesto)))].map(b => b.toString(16).padStart(2, "0")).join("");
  return calc === v1;
}

// Processa uma notificação. Devolve o que mudou (para teste) ou null.
export async function processarNotificacao(env, tipo, id) {
  const db = env.DB;
  if (tipo === "payment") {
    const pg = await mp(env, "GET", `/v1/payments/${encodeURIComponent(id)}`);
    const [origem, uid, produtoId] = String(pg.external_reference || "").split(":");
    const p = PRODUTOS[produtoId];
    if (origem !== "compra" || !p || pg.status !== "approved" || Math.round(pg.transaction_amount * 100) < p.centavos) return null;
    return creditar(db, Number(uid), `pg:${pg.id}`, produtoId, p.creditos, Math.round(pg.transaction_amount * 100));
  }
  if (tipo === "subscription_preapproval") {
    const a = await mp(env, "GET", `/preapproval/${encodeURIComponent(id)}`);
    const [origem, uid] = String(a.external_reference || "").split(":");
    if (origem !== "assinatura") return null;
    await db.prepare("UPDATE usuarios SET assinatura_id = ?, assinatura_status = ? WHERE id = ?").bind(a.id, a.status, Number(uid)).run();
    return { assinatura: a.status };
  }
  if (tipo === "subscription_authorized_payment") {
    // Cobrança mensal da assinatura: libera as análises do mês.
    const c = await mp(env, "GET", `/authorized_payments/${encodeURIComponent(id)}`);
    if (c.status !== "processed" && c.payment?.status !== "approved") return null;
    const u = await db.prepare("SELECT id FROM usuarios WHERE assinatura_id = ?").bind(c.preapproval_id).first();
    if (!u) return null;
    const p = PRODUTOS.mensal;
    return creditar(db, u.id, `ap:${c.id}`, "mensal", p.creditos, Math.round((c.transaction_amount || p.centavos / 100) * 100));
  }
  return null;
}

// Registra a compra e soma os créditos uma única vez (o id do pagamento é único no banco).
export async function creditar(db, uid, pagamentoId, produto, creditos, centavos) {
  const r = await db.prepare("INSERT OR IGNORE INTO compras (usuario_id, pagamento_id, produto, creditos, valor_centavos) VALUES (?, ?, ?, ?, ?)")
    .bind(uid, pagamentoId, produto, creditos, centavos).run();
  if (!r.meta.changes) return { repetido: true };
  await db.prepare("UPDATE usuarios SET creditos = creditos + ? WHERE id = ?").bind(creditos, uid).run();
  return { creditado: creditos };
}
