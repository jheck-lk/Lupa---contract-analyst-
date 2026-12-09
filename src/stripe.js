// Pagamentos pelo Stripe (cartão e, se ativados no painel do Stripe, Pix e boleto; assinatura mensal no cartão).
// Segredos: STRIPE_CHAVE (chave secreta, sk_test_... para testar, sk_live_... de verdade)
// e STRIPE_WEBHOOK_SEGREDO (whsec_..., do endpoint /api/webhooks/stripe no painel do Stripe).
//
// Mesma regra do Mercado Pago: o aviso recebido nunca é tomado como verdade. O servidor confere a
// assinatura do aviso e ainda busca o evento direto na API do Stripe, com a própria chave.
import { PRODUTOS } from "./produtos.js";
import { creditar } from "./pagamento.js";

const API = "https://api.stripe.com/v1";
export const stripeConfigurado = env => Boolean(env.STRIPE_CHAVE);

// O Stripe recebe formulário (a[b][c]=valor), não JSON.
function formulario(obj, prefixo = "", saida = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const nome = prefixo ? `${prefixo}[${k}]` : k;
    if (typeof v === "object") formulario(v, nome, saida); else saida.append(nome, String(v));
  }
  return saida;
}

async function stripe(env, metodo, caminho, corpo) {
  const r = await fetch(API + caminho, {
    method: metodo,
    headers: { "Authorization": `Bearer ${env.STRIPE_CHAVE}`,
      ...(corpo ? { "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": crypto.randomUUID() } : {}) },
    body: corpo ? formulario(corpo) : undefined
  });
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Stripe recusou (${r.status}).`);
  return dados;
}

const preco = (p, recorrente) => ({
  currency: "brl", unit_amount: p.centavos,
  product_data: { name: `Lupa de contratos: ${p.nome}` },
  ...(recorrente ? { recurring: { interval: "month" } } : {})
});

// Compra avulsa ou pacote: cria a página de pagamento do Stripe e devolve o link.
export async function criarCheckoutStripe(env, origem, usuario, produtoId) {
  const p = PRODUTOS[produtoId];
  const s = await stripe(env, "POST", "/checkout/sessions", {
    mode: "payment",
    line_items: [{ price_data: preco(p), quantity: 1 }],
    customer_email: usuario.email,
    client_reference_id: String(usuario.id),
    metadata: { usuario: usuario.id, produto: produtoId },
    success_url: `${origem}/conta/?pagamento=aprovado`,
    cancel_url: `${origem}/precos/`,
    locale: "pt-BR"
  });
  return s.url;
}

// Plano mensal: o Stripe cobra todo mês no cartão. Os créditos entram a cada fatura paga.
export async function criarAssinaturaStripe(env, origem, usuario) {
  const p = PRODUTOS.mensal;
  const s = await stripe(env, "POST", "/checkout/sessions", {
    mode: "subscription",
    line_items: [{ price_data: preco(p, true), quantity: 1 }],
    customer_email: usuario.email,
    client_reference_id: String(usuario.id),
    metadata: { usuario: usuario.id, produto: "mensal" },
    subscription_data: { metadata: { usuario: usuario.id } },
    success_url: `${origem}/conta/?assinatura=ok`,
    cancel_url: `${origem}/precos/`,
    locale: "pt-BR"
  });
  return { link: s.url };
}

// Cancela no fim do mês já pago: sem nova cobrança, e o que foi pago continua valendo.
export const cancelarAssinaturaStripe = (env, id) =>
  stripe(env, "POST", `/subscriptions/${encodeURIComponent(id)}`, { cancel_at_period_end: true });

// Confere o cabeçalho Stripe-Signature (t=...,v1=...) sobre o corpo cru. Avisos com mais de 5 minutos são recusados.
export async function avisoStripeAutentico(env, corpo, cabecalho, agora = Date.now()) {
  if (!env.STRIPE_WEBHOOK_SEGREDO) return true; // sem segredo, vale só a reconsulta à API (que acontece sempre)
  const partes = String(cabecalho || "").split(",").map(x => x.split("="));
  const t = partes.find(([k]) => k === "t")?.[1];
  const v1s = partes.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!t || !v1s.length || Math.abs(agora / 1000 - Number(t)) > 300) return false;
  const chave = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.STRIPE_WEBHOOK_SEGREDO), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const calc = [...new Uint8Array(await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(`${t}.${corpo}`)))].map(b => b.toString(16).padStart(2, "0")).join("");
  return v1s.some(v => v.length === calc.length && [...v].reduce((d, c, i) => d | (c.charCodeAt(0) ^ calc.charCodeAt(i)), 0) === 0);
}

const STATUS = { active: "authorized", trialing: "authorized", past_due: "paused", unpaid: "paused", canceled: "cancelled", incomplete_expired: "cancelled" };

// Processa um evento pelo id, buscando-o na API. Devolve o que mudou (para teste) ou null.
export async function processarEventoStripe(env, eventoId) {
  const db = env.DB;
  const ev = await stripe(env, "GET", `/events/${encodeURIComponent(eventoId)}`);
  const o = ev.data?.object || {};

  if (ev.type === "checkout.session.completed" || ev.type === "checkout.session.async_payment_succeeded") {
    const uid = Number(o.metadata?.usuario), produtoId = o.metadata?.produto;
    if (!uid) return null;
    if (o.mode === "subscription") {
      if (!o.subscription) return null;
      await db.prepare("UPDATE usuarios SET assinatura_id = ?, assinatura_status = ? WHERE id = ?").bind(o.subscription, "authorized", uid).run();
      return { assinatura: "authorized" };
    }
    const p = PRODUTOS[produtoId];
    if (!p || p.tipo !== "compra" || o.payment_status !== "paid" || o.currency !== "brl" || o.amount_total < p.centavos) return null;
    return creditar(db, uid, `st:${o.id}`, produtoId, p.creditos, o.amount_total);
  }

  if (ev.type === "invoice.paid") {
    // Cada fatura paga do plano mensal (a primeira e as seguintes) libera as análises do mês.
    const subId = o.subscription || o.parent?.subscription_details?.subscription;
    if (!subId || o.currency !== "brl" || o.amount_paid < PRODUTOS.mensal.centavos) return null;
    const sub = await stripe(env, "GET", `/subscriptions/${encodeURIComponent(subId)}`);
    const uid = Number(sub.metadata?.usuario);
    if (!uid) return null;
    await db.prepare("UPDATE usuarios SET assinatura_id = ?, assinatura_status = ? WHERE id = ?").bind(subId, "authorized", uid).run();
    return creditar(db, uid, `st:${o.id}`, "mensal", PRODUTOS.mensal.creditos, o.amount_paid);
  }

  if (ev.type === "customer.subscription.updated" || ev.type === "customer.subscription.deleted") {
    const uid = Number(o.metadata?.usuario);
    if (!uid) return null;
    const status = ev.type === "customer.subscription.deleted" || o.cancel_at_period_end ? "cancelled" : (STATUS[o.status] || o.status);
    await db.prepare("UPDATE usuarios SET assinatura_id = ?, assinatura_status = ? WHERE id = ?").bind(o.id, status, uid).run();
    return { assinatura: status };
  }
  return null;
}
