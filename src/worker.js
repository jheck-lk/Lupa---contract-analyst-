// O servidor da Lupa (Cloudflare Worker).
// Regras importantes:
//  - O texto do contrato e a análise NUNCA são salvos nem escritos em log. Lê, analisa e descarta.
//  - Os créditos são controlados aqui, nunca no navegador.
//  - Na análise grátis, os pontos escondidos nunca saem do servidor.
import { analisar, cortarParaGratis, MAX_CARACTERES } from "./analise.js";
import { criarIA } from "./ia.js";
import { verificarTokenGoogle, cookieDeSessao, cookieDeSaida, lerSessao } from "./sessao.js";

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

  // Uma vez por dia: apaga registros de acesso com mais de 6 meses.
  async scheduled(_evento, env) {
    await env.DB.prepare("DELETE FROM registros_acesso WHERE quando < datetime('now', '-6 months')").run();
  }
};

async function rotear(request, env, ctx, url) {
  const rota = `${request.method} ${url.pathname}`;

  // Proteção contra outro site fazer pedidos em nome do usuário logado.
  if (request.method === "POST") {
    const origem = request.headers.get("Origin");
    if (origem && origem !== url.origin) return erro(403, "origem", "Pedido de outro site.");
  }

  if (rota === "GET /api/config") {
    return json({ googleClientId: env.GOOGLE_CLIENT_ID || "", turnstileSiteKey: env.TURNSTILE_SITE_KEY || "", modoDev: modoDev(env, url) });
  }

  if (rota === "POST /api/entrar") {
    const { credential } = await lerCorpo(request);
    let pessoa;
    try { pessoa = await verificarTokenGoogle(credential, env.GOOGLE_CLIENT_ID); }
    catch (e) { return erro(401, "login", e.message); }
    return entrar(env, ctx, request, url, pessoa);
  }

  if (rota === "POST /api/sair") return json({ ok: true }, 200, { "Set-Cookie": cookieDeSaida(!ehLocal(url)) });

  // ----- só para testar no computador (nunca funciona no site publicado) -----
  if (rota === "POST /api/dev/entrar" && modoDev(env, url)) {
    const { email = "teste@exemplo.com" } = await lerCorpo(request);
    return entrar(env, ctx, request, url, { googleId: "dev:" + email, email, nome: "Pessoa de teste" });
  }
  if (rota === "POST /api/dev/creditos" && modoDev(env, url)) {
    const uid = await lerSessao(request, env.SESSAO_SEGREDO);
    if (!uid) return erro(401, "sessao", "Entre primeiro.");
    await env.DB.prepare("UPDATE usuarios SET creditos = creditos + 1 WHERE id = ?").bind(uid).run();
    return json(await dadosDoUsuario(env, uid));
  }

  // ----- daqui para baixo, só com login -----
  const uid = await lerSessao(request, env.SESSAO_SEGREDO);
  if (!uid) return erro(401, "sessao", "Entre com sua conta Google para continuar.");
  const usuario = await dadosDoUsuario(env, uid);
  if (!usuario) return erro(401, "sessao", "Entre com sua conta Google para continuar.");

  if (rota === "GET /api/eu") return json(usuario);

  if (rota === "POST /api/analisar") return rotaAnalisar(request, env, ctx, url, uid);

  return erro(404, "nao_encontrado", "Rota não existe.");
}

async function lerCorpo(request) {
  try { return await request.json(); } catch { return {}; }
}

function registrarAcesso(env, ctx, request, uid, rota) {
  // Só data, hora, IP e a rota (Marco Civil). Nada do contrato.
  ctx.waitUntil(env.DB.prepare("INSERT INTO registros_acesso (ip, usuario_id, rota) VALUES (?, ?, ?)")
    .bind(request.headers.get("CF-Connecting-IP") || "", uid, rota).run().catch(() => {}));
}

async function dadosDoUsuario(env, uid) {
  const u = await env.DB.prepare("SELECT email, nome, gratis_usada, creditos FROM usuarios WHERE id = ?").bind(uid).first();
  return u && { email: u.email, nome: u.nome, creditos: u.creditos, gratisDisponivel: !u.gratis_usada };
}

async function entrar(env, ctx, request, url, pessoa) {
  await env.DB.prepare(`INSERT INTO usuarios (google_id, email, nome) VALUES (?, ?, ?)
      ON CONFLICT (google_id) DO UPDATE SET email = excluded.email, nome = excluded.nome`)
    .bind(pessoa.googleId, pessoa.email, pessoa.nome).run();
  const { id } = await env.DB.prepare("SELECT id FROM usuarios WHERE google_id = ?").bind(pessoa.googleId).first();
  registrarAcesso(env, ctx, request, id, "entrar");
  return json(await dadosDoUsuario(env, id), 200, { "Set-Cookie": await cookieDeSessao(id, env.SESSAO_SEGREDO, !ehLocal(url)) });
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

async function rotaAnalisar(request, env, ctx, url, uid) {
  const { texto: bruto, turnstile } = await lerCorpo(request);
  const texto = String(bruto || "").trim();
  if (texto.length < 80) return erro(400, "curto", "Cole o contrato inteiro, ou pelo menos algumas cláusulas.");
  if (texto.length > MAX_CARACTERES) return erro(413, "longo", `O contrato passou do limite de ${MAX_CARACTERES.toLocaleString("pt-BR")} caracteres (umas 25 páginas).`);

  if (!(await verificarTurnstile(env, url, turnstile, request.headers.get("CF-Connecting-IP"))))
    return erro(403, "robo", "Não conseguimos confirmar que você não é um robô. Recarregue a página e tente de novo.");

  // Cobra ANTES de analisar, num passo só no banco (dois cliques ao mesmo tempo não gastam o mesmo crédito).
  // Tem crédito? Análise completa. Não tem, mas ainda não usou a grátis? Análise grátis.
  let tipo = null;
  const credito = await env.DB.prepare("UPDATE usuarios SET creditos = creditos - 1 WHERE id = ? AND creditos > 0").bind(uid).run();
  if (credito.meta.changes) tipo = "completa";
  else {
    const gratis = await env.DB.prepare("UPDATE usuarios SET gratis_usada = 1 WHERE id = ? AND gratis_usada = 0").bind(uid).run();
    if (gratis.meta.changes) tipo = "gratis";
  }
  if (!tipo) return erro(402, "sem_creditos", "Você já usou sua análise grátis. Compre uma análise para continuar.");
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
    return erro(502, "ia", "Não deu para analisar agora. Tente de novo. Nada foi cobrado.");
  }

  // Se alguma leitura falhou, a análise pode estar incompleta: não cobra.
  const cobrada = resultado.falhas === 0;
  if (!cobrada) await devolver();

  const saida = tipo === "gratis" ? cortarParaGratis(resultado) : { ...resultado, ocultos: 0 };
  return json({ tipo, cobrada, ...saida, usuario: await dadosDoUsuario(env, uid) });
}
