// Testa a liberação de créditos com um Mercado Pago de mentira (sem rede, sem conta).
import { test } from "node:test";
import assert from "node:assert/strict";
import { processarNotificacao, notificacaoAutentica } from "../src/pagamento.js";

// Banco de mentira: só entende os comandos que pagamento.js usa.
function bancoFalso() {
  const usuarios = { 7: { id: 7, creditos: 0, assinatura_id: "pre1", assinatura_status: null } }, compras = new Map();
  return {
    usuarios, compras,
    prepare(sql) {
      return { bind: (...v) => ({
        async run() {
          if (sql.startsWith("INSERT OR IGNORE INTO compras")) { if (compras.has(v[1])) return { meta: { changes: 0 } }; compras.set(v[1], v); return { meta: { changes: 1 } }; }
          if (sql.startsWith("UPDATE usuarios SET creditos")) { usuarios[v[1]].creditos += v[0]; return { meta: { changes: 1 } }; }
          if (sql.startsWith("UPDATE usuarios SET assinatura_id")) { Object.assign(usuarios[v[2]], { assinatura_id: v[0], assinatura_status: v[1] }); return { meta: { changes: 1 } }; }
          throw new Error("SQL inesperado: " + sql);
        },
        async first() { if (sql.includes("WHERE assinatura_id")) return Object.values(usuarios).find(u => u.assinatura_id === v[0]) || null; throw new Error(sql); }
      }) };
    }
  };
}

function mpFalso(respostas) {
  globalThis.fetch = async url => {
    const chave = Object.keys(respostas).find(k => url.endsWith(k));
    return new Response(JSON.stringify(respostas[chave] || {}), { status: chave ? 200 : 404 });
  };
}

test("pagamento aprovado libera os créditos uma vez só", async () => {
  const env = { MP_ACESSO: "TEST", DB: bancoFalso() };
  mpFalso({ "/v1/payments/55": { id: 55, status: "approved", transaction_amount: 69.9, external_reference: "compra:7:pacote" } });
  assert.deepEqual(await processarNotificacao(env, "payment", "55"), { creditado: 5 });
  assert.deepEqual(await processarNotificacao(env, "payment", "55"), { repetido: true }); // aviso repetido
  assert.equal(env.DB.usuarios[7].creditos, 5);
});

test("pagamento pendente, recusado ou com valor menor não libera nada", async () => {
  const env = { MP_ACESSO: "TEST", DB: bancoFalso() };
  mpFalso({
    "/v1/payments/1": { id: 1, status: "pending", transaction_amount: 19.9, external_reference: "compra:7:avulsa" },
    "/v1/payments/2": { id: 2, status: "rejected", transaction_amount: 19.9, external_reference: "compra:7:avulsa" },
    "/v1/payments/3": { id: 3, status: "approved", transaction_amount: 1, external_reference: "compra:7:pacote" },
    "/v1/payments/4": { id: 4, status: "approved", transaction_amount: 14.9, external_reference: "outra-coisa" }
  });
  for (const id of ["1", "2", "3", "4"]) assert.equal(await processarNotificacao(env, "payment", id), null);
  assert.equal(env.DB.usuarios[7].creditos, 0);
});

test("assinatura: status atualizado e cada cobrança mensal libera as análises do plano", async () => {
  const env = { MP_ACESSO: "TEST", DB: bancoFalso() };
  mpFalso({
    "/preapproval/pre1": { id: "pre1", status: "authorized", external_reference: "assinatura:7" },
    "/authorized_payments/900": { id: 900, preapproval_id: "pre1", status: "processed", transaction_amount: 39.9 }
  });
  await processarNotificacao(env, "subscription_preapproval", "pre1");
  assert.equal(env.DB.usuarios[7].assinatura_status, "authorized");
  assert.deepEqual(await processarNotificacao(env, "subscription_authorized_payment", "900"), { creditado: 5 });
  assert.deepEqual(await processarNotificacao(env, "subscription_authorized_payment", "900"), { repetido: true });
  assert.equal(env.DB.usuarios[7].creditos, 5);
});

test("notificação com assinatura secreta errada é recusada", async () => {
  const env = { MP_WEBHOOK_SEGREDO: "segredo" };
  const req = new Request("https://x/api/webhooks/mercadopago", { headers: { "x-signature": "ts=1,v1=abc", "x-request-id": "r" } });
  assert.equal(await notificacaoAutentica(env, req, "55"), false);
  const manifesto = "id:55;request-id:r;ts:1;";
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode("segredo"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const v1 = Buffer.from(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(manifesto))).toString("hex");
  const certa = new Request("https://x/", { headers: { "x-signature": `ts=1,v1=${v1}`, "x-request-id": "r" } });
  assert.equal(await notificacaoAutentica(env, certa, "55"), true);
});

// ---------- Stripe ----------
import { processarEventoStripe, avisoStripeAutentico } from "../src/stripe.js";

function stripeFalso(eventos, extras = {}) {
  globalThis.fetch = async url => {
    const m = String(url).match(/\/events\/(.+)$/);
    const corpo = m ? eventos[m[1]] : Object.entries(extras).find(([k]) => String(url).endsWith(k))?.[1];
    return new Response(JSON.stringify(corpo || {}), { status: corpo ? 200 : 404 });
  };
}

test("Stripe: compra paga libera créditos uma vez; não paga ou valor menor não libera", async () => {
  const env = { STRIPE_CHAVE: "sk_test", DB: bancoFalso() };
  const sessao = (id, extra) => ({ type: "checkout.session.completed", data: { object: { id, mode: "payment", payment_status: "paid", currency: "brl", amount_total: 6990, metadata: { usuario: "7", produto: "pacote" }, ...extra } } });
  stripeFalso({ evt_1: sessao("cs_1"), evt_2: sessao("cs_2", { payment_status: "unpaid" }), evt_3: sessao("cs_3", { amount_total: 100 }) });
  assert.deepEqual(await processarEventoStripe(env, "evt_1"), { creditado: 5 });
  assert.deepEqual(await processarEventoStripe(env, "evt_1"), { repetido: true });
  assert.equal(await processarEventoStripe(env, "evt_2"), null);
  assert.equal(await processarEventoStripe(env, "evt_3"), null);
  assert.equal(env.DB.usuarios[7].creditos, 5);
});

test("Stripe: cada fatura paga do plano mensal libera as análises e ativa a assinatura", async () => {
  const env = { STRIPE_CHAVE: "sk_test", DB: bancoFalso() };
  stripeFalso(
    { evt_f: { type: "invoice.paid", data: { object: { id: "in_1", currency: "brl", amount_paid: 3990, parent: { subscription_details: { subscription: "sub_9" } } } } },
      evt_c: { type: "customer.subscription.deleted", data: { object: { id: "sub_9", status: "canceled", metadata: { usuario: "7" } } } } },
    { "/subscriptions/sub_9": { id: "sub_9", metadata: { usuario: "7" } } }
  );
  assert.deepEqual(await processarEventoStripe(env, "evt_f"), { creditado: 5 });
  assert.equal(env.DB.usuarios[7].assinatura_id, "sub_9");
  assert.equal(env.DB.usuarios[7].assinatura_status, "authorized");
  await processarEventoStripe(env, "evt_c");
  assert.equal(env.DB.usuarios[7].assinatura_status, "cancelled");
});

test("Stripe: aviso com assinatura errada ou velha é recusado", async () => {
  const env = { STRIPE_WEBHOOK_SEGREDO: "whsec_x" };
  const corpo = '{"id":"evt_1"}', t = 1700000000;
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode("whsec_x"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const v1 = Buffer.from(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${t}.${corpo}`))).toString("hex");
  assert.equal(await avisoStripeAutentico(env, corpo, `t=${t},v1=${v1}`, t * 1000), true);
  assert.equal(await avisoStripeAutentico(env, corpo, `t=${t},v1=abc`, t * 1000), false);
  assert.equal(await avisoStripeAutentico(env, corpo + " ", `t=${t},v1=${v1}`, t * 1000), false);
  assert.equal(await avisoStripeAutentico(env, corpo, `t=${t},v1=${v1}`, (t + 3600) * 1000), false);
});
