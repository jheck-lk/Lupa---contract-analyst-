// Testa os avisos da Kiwify num banco SQLite de verdade (o mesmo formato do D1), sem rede.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { processarAvisoKiwify, avisoKiwifyAutentico, resgatarPendentes, planoDoProduto } from "../src/kiwify.js";

function banco() {
  const db = new DatabaseSync(":memory:");
  for (const f of readdirSync("migrations").sort()) db.exec(readFileSync("migrations/" + f, "utf8"));
  db.exec("INSERT INTO usuarios (id, email, email_normal) VALUES (7, 'Maria@Exemplo.com', 'maria@exemplo.com')");
  const d1 = {
    sql: db,
    prepare: sql => ({ bind: (...v) => ({
      async run() { const r = db.prepare(sql).run(...v); return { meta: { changes: Number(r.changes) } }; },
      async first() { return db.prepare(sql).get(...v) ?? null; },
      async all() { return { results: db.prepare(sql).all(...v) }; }
    }) })
  };
  return d1;
}
const saldo = (db, id = 7) => ({ ...db.sql.prepare("SELECT creditos, assinatura_id, assinatura_status FROM usuarios WHERE id = ?").get(id) });
const venda = (extra = {}) => ({ order_id: "ped-1", order_status: "paid", webhook_event_type: "order_approved",
  Customer: { email: "maria@exemplo.com" }, Product: { product_id: "p1", product_name: "Lupa - Pacote com 5 análises" },
  Commissions: { charge_amount: 6990 }, ...extra });

test("Kiwify: compra paga libera as análises uma vez só", async () => {
  const env = { DB: banco() };
  assert.deepEqual(await processarAvisoKiwify(env, venda()), { creditado: 5 });
  assert.deepEqual(await processarAvisoKiwify(env, venda()), { repetido: true });
  assert.equal(saldo(env.DB).creditos, 5);
});

test("Kiwify: compra não paga não libera nada; estorno tira as análises", async () => {
  const env = { DB: banco() };
  assert.equal(await processarAvisoKiwify(env, venda({ order_status: "waiting_payment", webhook_event_type: "billet_created" })), null);
  await processarAvisoKiwify(env, venda());
  assert.deepEqual(await processarAvisoKiwify(env, venda({ order_status: "refunded", webhook_event_type: "order_refunded" })), { estornado: 5 });
  assert.deepEqual(await processarAvisoKiwify(env, venda({ order_status: "refunded", webhook_event_type: "order_refunded" })), { repetido: true });
  assert.equal(saldo(env.DB).creditos, 0);
});

test("Kiwify: compra com e-mail sem conta fica guardada e entra quando a conta existe", async () => {
  const env = { DB: banco() };
  assert.deepEqual(await processarAvisoKiwify(env, venda({ Customer: { email: "Joao.Silva+loja@gmail.com" } })), { pendente: 5 });
  env.DB.sql.exec("INSERT INTO usuarios (id, email, email_normal) VALUES (8, 'joaosilva@gmail.com', 'joaosilva@gmail.com')");
  assert.equal(await resgatarPendentes(env, 8, "joaosilva@gmail.com"), 1);
  assert.equal(saldo(env.DB, 8).creditos, 5);
  assert.equal(await resgatarPendentes(env, 8, "joaosilva@gmail.com"), 0);
});

test("Kiwify: assinatura ativa, cada renovação libera o mês, cancelamento desliga", async () => {
  const env = { DB: banco() };
  const mensal = { Product: { product_id: "p3", product_name: "Lupa - Plano mensal" }, subscription_id: "ass-1", Commissions: { charge_amount: 3990 } };
  await processarAvisoKiwify(env, venda({ ...mensal, order_id: "m1" }));
  await processarAvisoKiwify(env, venda({ ...mensal, order_id: "m2", webhook_event_type: "subscription_renewed" }));
  assert.deepEqual(saldo(env.DB), { creditos: 10, assinatura_id: "kw:ass-1", assinatura_status: "authorized" });
  await processarAvisoKiwify(env, { webhook_event_type: "subscription_canceled", Customer: { email: "maria@exemplo.com" }, subscription_id: "ass-1" });
  assert.equal(saldo(env.DB).assinatura_status, "cancelled");
});

test("Kiwify: plano reconhecido pela lista de produtos ou pelo nome", () => {
  const env = { KIWIFY_PRODUTOS: "abc:avulsa, def:mensal" };
  assert.equal(planoDoProduto(env, { product_id: "abc", product_name: "qualquer" }), "avulsa");
  assert.equal(planoDoProduto({}, { product_name: "Análise avulsa" }), "avulsa");
  assert.equal(planoDoProduto({}, { product_name: "Pacote 5" }), "pacote");
  assert.equal(planoDoProduto({}, { product_name: "Outra coisa" }), null);
});

test("Kiwify: aviso com assinatura errada é recusado", async () => {
  const env = { KIWIFY_TOKEN: "tok" }, corpo = '{"order_id":"1"}';
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode("tok"), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const certa = Buffer.from(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(corpo))).toString("hex");
  assert.equal(await avisoKiwifyAutentico(env, corpo, certa), true);
  assert.equal(await avisoKiwifyAutentico(env, corpo, "abc"), false);
  assert.equal(await avisoKiwifyAutentico(env, corpo + " ", certa), false);
  assert.equal(await avisoKiwifyAutentico({}, corpo, certa), false);
});
