// O servidor da Lupa (Cloudflare Worker).
// Regras importantes:
//  - O texto do contrato e a análise NUNCA são salvos nem escritos em log. Lê, analisa e descarta.
//  - Créditos, assinatura e análise grátis são controlados aqui, nunca no navegador.
//  - Na análise grátis, os pontos escondidos nunca saem do servidor.
import { analisar, cortarParaGratis, MAX_CARACTERES } from "./analise.js";
import { criarIA } from "./ia.js";
import { verificarTokenGoogle, cookieDeSessao, cookieDeSaida, lerSessao } from "./sessao.js";
import { gerarHashSenha, conferirSenha, senhaFraca, novoCodigo, hashCodigo, normalizarEmail, emailValido } from "./senha.js";
import { emailConfigurado, enviarConfirmacao, enviarNovaSenha } from "./email.js";
import { pagamentoConfigurado as mpConfigurado, criarCheckout, criarAssinatura, cancelarAssinatura, notificacaoAutentica, processarNotificacao } from "./pagamento.js";
import { stripeConfigurado, criarCheckoutStripe, criarAssinaturaStripe, cancelarAssinaturaStripe, avisoStripeAutentico, processarEventoStripe } from "./stripe.js";

import { kiwifyConfigurado, linkKiwify, linkDeCompraKiwify, avisoKiwifyAutentico, processarAvisoKiwify, resgatarPendentes } from "./kiwify.js";

// Qual empresa de pagamento usar: Stripe, se a chave estiver no painel; senão Kiwify, se houver links; senão Mercado Pago.
// Sem nenhum, o pagamento fica desligado e os cliques nos planos são guardados.
const pagadora = env => stripeConfigurado(env) ? "Stripe" : kiwifyConfigurado(env) ? "Kiwify" : mpConfigurado(env) ? "Mercado Pago" : null;
const pagamentoConfigurado = env => Boolean(pagadora(env));
import { PRODUTOS, paraOFront } from "./produtos.js";

const json = (dados, status = 200, extra = {}) =>
  new Response(JSON.stringify(dados), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra } });
const erro = (status, codigo, mensagem) => json({ erro: codigo, mensagem }, status);

const ehLocal = url => ["localhost", "127.0.0.1"].includes(url.hostname);
const modoDev = (env, url) => env.MODO_DEV === "1" && ehLocal(url);

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    try {
      return await rotear(request, env, ctx, url);
    } catch (e) {
      // Nunca devolve detalhes internos (e nunca o texto do contrato).
      return erro(500, "interno", "Algo deu errado do nosso lado. Tente de novo.");
    }
  },

  // Uma vez por dia: apaga registros de acesso com mais de 6 meses e links vencidos.
  async scheduled(_evento, env) {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM registros_acesso WHERE quando < datetime('now', '-6 months')"),
      env.DB.prepare("DELETE FROM tokens WHERE expira_em < datetime('now')"),
      env.DB.prepare("DELETE FROM mensagens WHERE quando < datetime('now', '-1 year')")
    ]);
  }
};

async function rotear(request, env, ctx, url) {
  const rota = `${request.method} ${url.pathname}`;

  // Avisos do Mercado Pago vêm de outro site: tratados antes da checagem de origem.
  if (rota === "POST /api/webhooks/mercadopago") return webhookMercadoPago(request, env, url);
  if (rota === "POST /api/webhooks/stripe") return webhookStripe(request, env);
  if (rota === "POST /api/webhooks/kiwify") return webhookKiwify(request, env, url);

  // Proteção contra outro site fazer pedidos em nome de quem está logado.
  if (request.method === "POST") {
    const origem = request.headers.get("Origin");
    if (origem && origem !== url.origin) return erro(403, "origem", "Pedido de outro site.");
  }

  if (rota === "GET /api/config") {
    return json({
      googleClientId: env.GOOGLE_CLIENT_ID || "", turnstileSiteKey: env.TURNSTILE_SITE_KEY || "", modoDev: modoDev(env, url),
      emailAtivo: emailConfigurado(env) || modoDev(env, url), pagamentoAtivo: pagamentoConfigurado(env), pagadora: pagadora(env) || "Kiwify",
      produtos: paraOFront(), produtosAbertos: Object.keys(PRODUTOS).filter(id => pagadora(env) && (pagadora(env) !== "Kiwify" || linkKiwify(env, id)))
    });
  }

  // ---------- entrar e criar conta ----------
  if (rota === "POST /api/entrar/google") {
    const { credential } = await lerCorpo(request);
    let pessoa;
    try { pessoa = await verificarTokenGoogle(credential, env.GOOGLE_CLIENT_ID); }
    catch (e) { return erro(401, "login", e.message); }
    return entrarComGoogle(env, ctx, request, url, pessoa);
  }
  if (rota === "POST /api/cadastrar") return cadastrar(request, env, ctx, url);
  if (rota === "POST /api/entrar/senha") return entrarComSenha(request, env, ctx, url);
  if (rota === "POST /api/sair") return json({ ok: true }, 200, { "Set-Cookie": cookieDeSaida(!ehLocal(url)) });
  if (rota === "POST /api/confirmar-email") return confirmarEmail(request, env);
  if (rota === "POST /api/esqueci-senha") return esqueciSenha(request, env, ctx, url);
  if (rota === "POST /api/nova-senha") return novaSenha(request, env, url);
  if (rota === "POST /api/contato") return guardarMensagem(request, env, url);

  // ----- só para testar no computador (nunca funciona no site publicado) -----
  if (rota === "POST /api/dev/entrar" && modoDev(env, url)) {
    const { email = "teste@exemplo.com" } = await lerCorpo(request);
    return entrarComGoogle(env, ctx, request, url, { googleId: "dev:" + email, email, nome: "Pessoa de teste" });
  }
  if (rota === "POST /api/dev/creditos" && modoDev(env, url)) {
    const s = await sessaoValida(request, env);
    if (!s) return erro(401, "sessao", "Entre primeiro.");
    await env.DB.prepare("UPDATE usuarios SET creditos = creditos + 1 WHERE id = ?").bind(s.id).run();
    return json(await dadosDoUsuario(env, s.id));
  }

  // ----- daqui para baixo, só com login -----
  const s = await sessaoValida(request, env);
  if (!s) return erro(401, "sessao", "Entre na sua conta para continuar.");
  const uid = s.id;

  if (rota === "GET /api/eu") return json(await dadosDoUsuario(env, uid));
  if (rota === "POST /api/reenviar-confirmacao") return reenviarConfirmacao(env, url, uid);
  if (rota === "GET /api/conta/compras") {
    const { results } = await env.DB.prepare("SELECT produto, creditos, valor_centavos, criado_em FROM compras WHERE usuario_id = ? ORDER BY id DESC LIMIT 50").bind(uid).all();
    return json(results.map(c => ({ ...c, nome: PRODUTOS[c.produto]?.nome || c.produto })));
  }
  if (rota === "POST /api/conta/senha") return trocarSenha(request, env, url, uid);
  if (rota === "POST /api/conta/excluir") return excluirConta(request, env, url, uid);
  if (rota === "POST /api/pagamento/comprar") return comprar(request, env, url, uid);
  if (rota === "POST /api/pagamento/cancelar-assinatura") return cancelar(env, uid);
  if (rota === "POST /api/analisar") return rotaAnalisar(request, env, ctx, url, uid);
  if (rota === "POST /api/opiniao") return guardarOpiniao(request, env, uid);

  return erro(404, "nao_encontrado", "Rota não existe.");
}

async function lerCorpo(request) {
  try { return await request.json(); } catch { return {}; }
}

function registrarAcesso(env, ctx, request, uid, rota) {
  // Só data, hora, IP e a rota (Marco Civil). Nada do contrato, nada de senha.
  ctx.waitUntil(env.DB.prepare("INSERT INTO registros_acesso (ip, usuario_id, rota) VALUES (?, ?, ?)")
    .bind(request.headers.get("CF-Connecting-IP") || "", uid, rota).run().catch(() => {}));
}

async function sessaoValida(request, env) {
  const s = await lerSessao(request, env.SESSAO_SEGREDO);
  if (!s) return null;
  const u = await env.DB.prepare("SELECT sessao_versao FROM usuarios WHERE id = ?").bind(s.id).first();
  return u && u.sessao_versao === s.versao ? s : null;
}

async function dadosDoUsuario(env, uid) {
  let u = await env.DB.prepare("SELECT * FROM usuarios WHERE id = ?").bind(uid).first();
  // Compra feita na Kiwify antes de a conta existir: entra agora.
  if (u && await resgatarPendentes(env, uid, u.email)) u = await env.DB.prepare("SELECT * FROM usuarios WHERE id = ?").bind(uid).first();
  return u && {
    email: u.email, nome: u.nome, creditos: u.creditos, gratisDisponivel: !u.gratis_usada,
    emailConfirmado: Boolean(u.email_confirmado), temSenha: Boolean(u.senha_hash), temGoogle: Boolean(u.google_id),
    assinatura: u.assinatura_status === "authorized" ? "ativa" : u.assinatura_status === "pending" ? "pendente" : null,
    criadoEm: u.criado_em
  };
}

async function respostaDeEntrada(env, ctx, request, url, id, rota) {
  const u = await env.DB.prepare("SELECT sessao_versao FROM usuarios WHERE id = ?").bind(id).first();
  registrarAcesso(env, ctx, request, id, rota);
  return json(await dadosDoUsuario(env, id), 200, { "Set-Cookie": await cookieDeSessao(id, u.sessao_versao, env.SESSAO_SEGREDO, !ehLocal(url)) });
}

async function verificarTurnstile(env, url, token, ip) {
  if (!env.TURNSTILE_SEGREDO) return modoDev(env, url); // sem segredo, só passa no computador de teste
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SEGREDO);
  form.append("response", String(token || ""));
  if (ip) form.append("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
  return r.ok && (await r.json()).success === true;
}
const ERRO_ROBO = () => erro(403, "robo", "Não conseguimos confirmar que você não é um robô. Recarregue a página e tente de novo.");

// ---------- Google ----------
async function entrarComGoogle(env, ctx, request, url, pessoa) {
  const db = env.DB, normal = normalizarEmail(pessoa.email);
  let u = await db.prepare("SELECT id FROM usuarios WHERE google_id = ?").bind(pessoa.googleId).first();
  if (!u) {
    // Já existe conta com esse e-mail (criada com senha)? O Google confirmou o e-mail: liga as duas.
    u = await db.prepare("SELECT id FROM usuarios WHERE email_normal = ?").bind(normal).first();
    if (u) await db.prepare("UPDATE usuarios SET google_id = ?, email_confirmado = 1 WHERE id = ?").bind(pessoa.googleId, u.id).run();
    else {
      await db.prepare("INSERT INTO usuarios (email, email_normal, nome, google_id, email_confirmado, aceitou_termos_em) VALUES (?, ?, ?, ?, 1, datetime('now'))")
        .bind(pessoa.email, normal, pessoa.nome, pessoa.googleId).run();
      u = await db.prepare("SELECT id FROM usuarios WHERE google_id = ?").bind(pessoa.googleId).first();
    }
  }
  return respostaDeEntrada(env, ctx, request, url, u.id, "entrar:google");
}

// ---------- e-mail e senha ----------
async function criarLink(env, uid, tipo, horas) {
  const codigo = novoCodigo();
  await env.DB.prepare("INSERT INTO tokens (hash, usuario_id, tipo, expira_em) VALUES (?, ?, ?, datetime('now', ?))")
    .bind(await hashCodigo(codigo), uid, tipo, `+${horas} hours`).run();
  return codigo;
}

async function usarLink(env, codigo, tipo) {
  const hash = await hashCodigo(codigo);
  const t = await env.DB.prepare("SELECT usuario_id FROM tokens WHERE hash = ? AND tipo = ? AND expira_em > datetime('now')").bind(hash, tipo).first();
  if (t) await env.DB.prepare("DELETE FROM tokens WHERE hash = ?").bind(hash).run(); // cada link vale uma vez
  return t ? t.usuario_id : null;
}

async function mandarConfirmacao(env, url, uid, email) {
  const codigo = await criarLink(env, uid, "confirmar", 24);
  const link = `${url.origin}/confirmar-email/#${codigo}`;
  if (emailConfigurado(env)) await enviarConfirmacao(env, email, link);
  return modoDev(env, url) ? link : undefined; // no computador de teste, o link volta na resposta
}

async function cadastrar(request, env, ctx, url) {
  const { nome, email, senha, aceite, turnstile } = await lerCorpo(request);
  if (!emailValido(email)) return erro(400, "email", "Digite um e-mail válido.");
  const fraca = senhaFraca(senha); if (fraca) return erro(400, "senha", fraca);
  if (!aceite) return erro(400, "aceite", "Para criar a conta, aceite os Termos de Uso e a Política de Privacidade.");
  if (!(await verificarTurnstile(env, url, turnstile, request.headers.get("CF-Connecting-IP")))) return ERRO_ROBO();
  const normal = normalizarEmail(email);
  const existe = await env.DB.prepare("SELECT google_id FROM usuarios WHERE email_normal = ?").bind(normal).first();
  if (existe) return erro(409, "existe", existe.google_id ? "Já existe uma conta com esse e-mail. Entre com o Google." : "Já existe uma conta com esse e-mail. Entre ou recupere a senha.");
  await env.DB.prepare("INSERT INTO usuarios (email, email_normal, nome, senha_hash, aceitou_termos_em) VALUES (?, ?, ?, ?, datetime('now'))")
    .bind(String(email).trim(), normal, String(nome || "").trim().slice(0, 120), await gerarHashSenha(senha)).run();
  const { id } = await env.DB.prepare("SELECT id FROM usuarios WHERE email_normal = ?").bind(normal).first();
  let linkDev;
  try { linkDev = await mandarConfirmacao(env, url, id, String(email).trim()); } catch { /* a conta existe; dá para reenviar depois */ }
  const resp = await respostaDeEntrada(env, ctx, request, url, id, "cadastrar");
  if (!linkDev) return resp;
  const dados = await resp.json();
  return json({ ...dados, linkDev }, 200, { "Set-Cookie": resp.headers.get("Set-Cookie") });
}

async function entrarComSenha(request, env, ctx, url) {
  const { email, senha, turnstile } = await lerCorpo(request);
  if (!(await verificarTurnstile(env, url, turnstile, request.headers.get("CF-Connecting-IP")))) return ERRO_ROBO();
  const u = await env.DB.prepare("SELECT id, senha_hash, google_id FROM usuarios WHERE email_normal = ?").bind(normalizarEmail(email)).first();
  if (u && !u.senha_hash && u.google_id) return erro(401, "google", "Essa conta usa o Google. Toque em Entrar com Google.");
  if (!u || !(await conferirSenha(String(senha || ""), u.senha_hash))) return erro(401, "credenciais", "E-mail ou senha incorretos.");
  return respostaDeEntrada(env, ctx, request, url, u.id, "entrar:senha");
}

async function confirmarEmail(request, env) {
  const { codigo } = await lerCorpo(request);
  const uid = await usarLink(env, codigo, "confirmar");
  if (!uid) return erro(400, "link", "Esse link já foi usado ou venceu. Entre na sua conta e peça um novo.");
  await env.DB.prepare("UPDATE usuarios SET email_confirmado = 1 WHERE id = ?").bind(uid).run();
  return json({ ok: true });
}

async function reenviarConfirmacao(env, url, uid) {
  const u = await env.DB.prepare("SELECT email, email_confirmado FROM usuarios WHERE id = ?").bind(uid).first();
  if (u.email_confirmado) return json({ ok: true });
  if (!emailConfigurado(env) && !modoDev(env, url)) return erro(503, "email", "O envio de e-mails ainda não está ativo. Entre com o Google para usar a análise grátis.");
  const linkDev = await mandarConfirmacao(env, url, uid, u.email);
  return json({ ok: true, linkDev });
}

async function esqueciSenha(request, env, ctx, url) {
  const { email, turnstile } = await lerCorpo(request);
  if (!(await verificarTurnstile(env, url, turnstile, request.headers.get("CF-Connecting-IP")))) return ERRO_ROBO();
  if (!emailConfigurado(env) && !modoDev(env, url)) return erro(503, "email", "A recuperação de senha ainda não está ativa. Fale com a gente pelo e-mail de contato.");
  const u = await env.DB.prepare("SELECT id, email FROM usuarios WHERE email_normal = ?").bind(normalizarEmail(email)).first();
  let linkDev;
  if (u) {
    const codigo = await criarLink(env, u.id, "senha", 1);
    const link = `${url.origin}/nova-senha/#${codigo}`;
    if (emailConfigurado(env)) await enviarNovaSenha(env, u.email, link);
    if (modoDev(env, url)) linkDev = link;
    registrarAcesso(env, ctx, request, u.id, "esqueci-senha");
  }
  // A resposta é igual exista ou não a conta: ninguém descobre quais e-mails estão cadastrados.
  return json({ ok: true, linkDev });
}

async function novaSenha(request, env, url) {
  const { codigo, senha } = await lerCorpo(request);
  const fraca = senhaFraca(senha); if (fraca) return erro(400, "senha", fraca);
  const uid = await usarLink(env, codigo, "senha");
  if (!uid) return erro(400, "link", "Esse link já foi usado ou venceu. Peça um novo em Esqueci minha senha.");
  // Troca a senha, confirma o e-mail (o link chegou nele) e derruba as sessões abertas.
  await env.DB.prepare("UPDATE usuarios SET senha_hash = ?, email_confirmado = 1, sessao_versao = sessao_versao + 1 WHERE id = ?")
    .bind(await gerarHashSenha(senha), uid).run();
  return json({ ok: true });
}

async function trocarSenha(request, env, url, uid) {
  const { atual, nova } = await lerCorpo(request);
  const u = await env.DB.prepare("SELECT senha_hash FROM usuarios WHERE id = ?").bind(uid).first();
  if (u.senha_hash && !(await conferirSenha(String(atual || ""), u.senha_hash))) return erro(401, "senha_atual", "A senha atual está incorreta.");
  const fraca = senhaFraca(nova); if (fraca) return erro(400, "senha", fraca);
  await env.DB.prepare("UPDATE usuarios SET senha_hash = ?, sessao_versao = sessao_versao + 1 WHERE id = ?").bind(await gerarHashSenha(nova), uid).run();
  const v = await env.DB.prepare("SELECT sessao_versao FROM usuarios WHERE id = ?").bind(uid).first();
  // Mantém esta sessão aberta; as outras caem.
  return json({ ok: true }, 200, { "Set-Cookie": await cookieDeSessao(uid, v.sessao_versao, env.SESSAO_SEGREDO, !ehLocal(url)) });
}

// Excluir conta (direito do titular, LGPD): cancela a assinatura, apaga a conta e os links.
// As compras ficam pelo prazo da lei fiscal, sem ligação com a pessoa.
async function excluirConta(request, env, url, uid) {
  const { confirmacao } = await lerCorpo(request);
  if (String(confirmacao || "").trim().toUpperCase() !== "EXCLUIR") return erro(400, "confirmacao", "Digite EXCLUIR para confirmar.");
  const u = await env.DB.prepare("SELECT assinatura_id, assinatura_status FROM usuarios WHERE id = ?").bind(uid).first();
  if (u.assinatura_id && u.assinatura_status !== "cancelled" && pagamentoConfigurado(env)) {
    try {
    if (u.assinatura_id.startsWith("kw:")) return erro(400, "cancelar_na_kiwify", "O plano foi assinado pela Kiwify. Para cancelar, use o link \"Gerenciar assinatura\" no e-mail da compra que a Kiwify mandou. Assim que cancelar lá, o plano some daqui.");
    if (u.assinatura_id.startsWith("sub_")) await cancelarAssinaturaStripe(env, u.assinatura_id);
    else await cancelarAssinatura(env, u.assinatura_id);
  }
    catch { return erro(502, "assinatura", "Não conseguimos cancelar sua assinatura agora, então a conta não foi excluída. Tente de novo em alguns minutos."); }
  }
  await env.DB.batch([
    env.DB.prepare("DELETE FROM tokens WHERE usuario_id = ?").bind(uid),
    env.DB.prepare("UPDATE compras SET usuario_id = NULL WHERE usuario_id = ?").bind(uid),
    env.DB.prepare("UPDATE opinioes SET usuario_id = NULL WHERE usuario_id = ?").bind(uid),
    env.DB.prepare("DELETE FROM interesse WHERE usuario_id = ?").bind(uid),
    env.DB.prepare("DELETE FROM mensagens WHERE usuario_id = ?").bind(uid),
    env.DB.prepare("DELETE FROM usuarios WHERE id = ?").bind(uid)
  ]);
  return json({ ok: true }, 200, { "Set-Cookie": cookieDeSaida(!ehLocal(url)) });
}

// ---------- opinião de quem testou ----------
async function guardarOpiniao(request, env, uid) {
  const { ajudou, comentario } = await lerCorpo(request);
  if (typeof ajudou !== "boolean") return erro(400, "opiniao", "Escolha se a análise ajudou ou não.");
  const texto = String(comentario || "").trim().slice(0, 600);
  const hoje = await env.DB.prepare("SELECT COUNT(*) AS n FROM opinioes WHERE usuario_id = ? AND quando > datetime('now', '-1 day')").bind(uid).first();
  if (hoje.n >= 20) return erro(429, "opiniao", "Recebemos várias opiniões suas hoje. Obrigado!");
  await env.DB.prepare("INSERT INTO opinioes (usuario_id, ajudou, comentario) VALUES (?, ?, ?)").bind(uid, ajudou ? 1 : 0, texto || null).run();
  return json({ ok: true });
}

// ---------- formulário de contato ----------
const EMAIL_VALIDO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
async function guardarMensagem(request, env, url) {
  const { email, assunto, texto, turnstile } = await lerCorpo(request);
  const s = await sessaoValida(request, env);
  const msg = String(texto || "").trim().slice(0, 3000), resposta = String(email || "").trim().slice(0, 200);
  if (msg.length < 5) return erro(400, "mensagem", "Escreva sua mensagem.");
  if (!s && !EMAIL_VALIDO.test(resposta)) return erro(400, "email", "Coloque um e-mail para a gente responder.");
  if (!s && !(await verificarTurnstile(env, url, turnstile, request.headers.get("CF-Connecting-IP")))) return ERRO_ROBO();
  const hoje = await env.DB.prepare("SELECT COUNT(*) AS n FROM mensagens WHERE quando > datetime('now', '-1 day')").first();
  if (hoje.n >= 100) return erro(429, "mensagem", "Recebemos muitas mensagens hoje. Tente de novo amanhã.");
  const u = s ? await env.DB.prepare("SELECT email FROM usuarios WHERE id = ?").bind(s.id).first() : null;
  await env.DB.prepare("INSERT INTO mensagens (usuario_id, email, assunto, texto) VALUES (?, ?, ?, ?)")
    .bind(s?.id ?? null, resposta || u?.email || null, String(assunto || "").slice(0, 40) || null, msg).run();
  return json({ ok: true });
}

// ---------- pagamento ----------
async function comprar(request, env, url, uid) {
  const { produto } = await lerCorpo(request);
  const p = PRODUTOS[produto];
  if (!p) return erro(400, "produto", "Plano inexistente.");
  const fechado = !pagamentoConfigurado(env) || (pagadora(env) === "Kiwify" && !linkKiwify(env, produto));
  if (fechado) {
    // Guarda a intenção de compra (no máximo uma por plano por dia) para saber quem quer pagar.
    await env.DB.prepare("INSERT INTO interesse (usuario_id, produto) SELECT ?, ? WHERE NOT EXISTS (SELECT 1 FROM interesse WHERE usuario_id = ? AND produto = ? AND quando > datetime('now', '-1 day'))").bind(uid, produto, uid, produto).run();
    return erro(503, "pagamento_em_breve", "Os pagamentos ainda não estão ativos. Volte em breve.");
  }
  const u = await env.DB.prepare("SELECT id, email, assinatura_status FROM usuarios WHERE id = ?").bind(uid).first();
  if (pagadora(env) === "Kiwify") {
    if (p.tipo === "assinatura" && u.assinatura_status === "authorized") return erro(409, "assinante", "Você já tem o plano mensal ativo.");
    return json({ url: linkDeCompraKiwify(env, produto, u.email), email: u.email, pagadora: "Kiwify" });
  }
  try {
    if (p.tipo === "assinatura") {
      if (u.assinatura_status === "authorized") return erro(409, "assinante", "Você já tem o plano mensal ativo.");
      if (stripeConfigurado(env)) return json({ url: (await criarAssinaturaStripe(env, url.origin, u)).link });
      const a = await criarAssinatura(env, url.origin, u);
      await env.DB.prepare("UPDATE usuarios SET assinatura_id = ?, assinatura_status = 'pending' WHERE id = ?").bind(a.id, uid).run();
      return json({ url: a.link });
    }
    if (stripeConfigurado(env)) return json({ url: await criarCheckoutStripe(env, url.origin, u, produto) });
    return json({ url: await criarCheckout(env, url.origin, u, produto) });
  } catch { return erro(502, "pagamento", "Não conseguimos abrir o pagamento agora. Tente de novo em alguns minutos."); }
}

async function cancelar(env, uid) {
  const u = await env.DB.prepare("SELECT assinatura_id, assinatura_status FROM usuarios WHERE id = ?").bind(uid).first();
  if (!u.assinatura_id || u.assinatura_status === "cancelled") return erro(400, "sem_assinatura", "Você não tem assinatura ativa.");
  try { await cancelarAssinatura(env, u.assinatura_id); }
  catch { return erro(502, "pagamento", "Não conseguimos cancelar agora. Tente de novo em alguns minutos."); }
  await env.DB.prepare("UPDATE usuarios SET assinatura_status = 'cancelled' WHERE id = ?").bind(uid).run();
  return json(await dadosDoUsuario(env, uid));
}

async function webhookMercadoPago(request, env, url) {
  if (!mpConfigurado(env)) return json({ ok: true });
  const corpo = await lerCorpo(request);
  const tipo = corpo.type || url.searchParams.get("type") || url.searchParams.get("topic");
  const id = corpo.data?.id || url.searchParams.get("data.id") || url.searchParams.get("id");
  if (!tipo || !id) return json({ ok: true });
  if (!(await notificacaoAutentica(env, request, id))) return erro(401, "assinatura", "Notificação inválida.");
  try { await processarNotificacao(env, tipo, id); }
  catch { return erro(500, "reprocessar", "Tente de novo."); } // o Mercado Pago reenvia
  return json({ ok: true });
}

async function webhookStripe(request, env) {
  if (!stripeConfigurado(env)) return json({ ok: true });
  const corpo = await request.text();
  if (!(await avisoStripeAutentico(env, corpo, request.headers.get("Stripe-Signature")))) return erro(401, "assinatura", "Aviso inválido.");
  let id;
  try { id = JSON.parse(corpo).id; } catch { return erro(400, "aviso", "Aviso ilegível."); }
  if (!/^evt_\w+$/.test(String(id))) return erro(400, "aviso", "Aviso sem evento.");
  try { await processarEventoStripe(env, id); }
  catch { return erro(500, "reprocessar", "Tente de novo."); } // o Stripe reenvia
  return json({ ok: true });
}

async function webhookKiwify(request, env, url) {
  const corpo = await request.text();
  if (!(await avisoKiwifyAutentico(env, corpo, url.searchParams.get("signature")))) return erro(401, "assinatura", "Aviso inválido.");
  let aviso;
  try { aviso = JSON.parse(corpo); } catch { return erro(400, "aviso", "Aviso ilegível."); }
  try { await processarAvisoKiwify(env, aviso.order || aviso); }
  catch { return erro(500, "reprocessar", "Tente de novo."); }
  return json({ ok: true });
}

// ---------- análise ----------
async function rotaAnalisar(request, env, ctx, url, uid) {
  // Sem anti-robô aqui: só quem já entrou chega nesta rota, e cada conta tem uma análise grátis
  // (o anti-robô fica no cadastro e no login por e-mail, e o limite por minuto vale para todos).
  const { texto: bruto } = await lerCorpo(request);
  const texto = String(bruto || "").trim();
  if (texto.length < 80) return erro(400, "curto", "Cole o contrato inteiro, ou pelo menos algumas cláusulas.");
  if (texto.length > MAX_CARACTERES) return erro(413, "longo", `O contrato passou do limite de ${MAX_CARACTERES.toLocaleString("pt-BR")} caracteres (umas 25 páginas).`);

  // Cobra ANTES de analisar, num passo só no banco (dois cliques ao mesmo tempo não gastam o mesmo crédito).
  // Tem crédito? Análise completa. Não tem, ainda não usou a grátis e confirmou o e-mail? Análise grátis.
  let tipo = null;
  const credito = await env.DB.prepare("UPDATE usuarios SET creditos = creditos - 1 WHERE id = ? AND creditos > 0").bind(uid).run();
  if (credito.meta.changes) tipo = "completa";
  else {
    const gratis = await env.DB.prepare("UPDATE usuarios SET gratis_usada = 1 WHERE id = ? AND gratis_usada = 0 AND email_confirmado = 1").bind(uid).run();
    if (gratis.meta.changes) tipo = "gratis";
  }
  if (!tipo) {
    const u = await env.DB.prepare("SELECT gratis_usada, email_confirmado FROM usuarios WHERE id = ?").bind(uid).first();
    if (!u.gratis_usada && !u.email_confirmado) return erro(403, "confirmar_email", "Confirme seu e-mail para liberar a análise grátis. Enviamos um link para a sua caixa de entrada.");
    return erro(402, "sem_creditos", "Você já usou sua análise grátis. Escolha um plano para continuar.");
  }
  registrarAcesso(env, ctx, request, uid, "analisar:" + tipo);

  const devolver = () => env.DB.prepare(tipo === "completa"
    ? "UPDATE usuarios SET creditos = creditos + 1 WHERE id = ?"
    : "UPDATE usuarios SET gratis_usada = 0 WHERE id = ?").bind(uid).run();

  let resultado;
  try {
    const ia = criarIA(env);
    resultado = await analisar(texto, ia.perguntar, ia.simultaneas);
  } catch (e) {
    await devolver();
    if (e.code === "rate_limited") return erro(429, "ocupado", "Muitos pedidos agora. Tente de novo em alguns minutos. Nada foi cobrado.");
    // Mostra o motivo só quando é uma mensagem nossa (sem pedaço do contrato), para dar para corrigir.
    const motivo = /^(A IA recusou|O Gemini recusou|Falta|Faltam|IA_PROVEDOR)/.test(e?.message || "") ? e.message : "a resposta da IA veio num formato inesperado.";
    return erro(502, "ia", `Não deu para analisar agora. Tente de novo. Nada foi cobrado. (Motivo: ${motivo})`);
  }

  // Se alguma leitura falhou, a análise pode estar incompleta: não cobra.
  const cobrada = resultado.falhas === 0;
  if (!cobrada) await devolver();

  const saida = tipo === "gratis" ? cortarParaGratis(resultado) : { ...resultado, ocultos: 0 };
  return json({ tipo, cobrada, ...saida, usuario: await dadosDoUsuario(env, uid) });
}
