// Código comum de todas as páginas: cabeçalho, rodapé, conversa com o servidor,
// anti-robô (Turnstile) e botão do Google.
(() => {
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const preco = centavos => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const LOGO = `<svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><circle cx="13" cy="13" r="10" fill="#ffd23f" stroke="#141b3d" stroke-width="2.6"/><path d="M8 14c1.4-1.6 2.6 1.6 4 0s2.6 1.6 4 0 2.4 1.4 3 .6" fill="none" stroke="#c42b3b" stroke-width="2" stroke-linecap="round"/><path d="m20.5 20.5 8 8" stroke="#141b3d" stroke-width="4" stroke-linecap="round"/></svg>`;

async function api(caminho, corpo) {
  let r;
  try {
    r = await fetch(caminho, corpo === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
  } catch { throw Object.assign(new Error("Sem conexão com a internet. Confira e tente de novo."), { status: 0 }); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.mensagem || "Não deu para falar com o servidor. Tente de novo."), { codigo: d.erro, status: r.status });
  return d;
}

let _config, _eu;
const config = () => (_config ??= api("/api/config").catch(() => ({})));
const eu = (recarregar = false) => {
  if (recarregar) _eu = null;
  return (_eu ??= api("/api/eu").catch(() => null));
};

// Para onde voltar depois de entrar (só caminhos do próprio site).
function voltarPara(padrao = "/app/") {
  const v = new URLSearchParams(location.search).get("voltar") || "";
  return /^\/(?!\/)[\w\-/?=&.#]*$/.test(v) ? v : padrao;
}
const comVoltar = (caminho, destino = location.pathname + location.search) => `${caminho}?voltar=${encodeURIComponent(destino)}`;

// ---------- cabeçalho e rodapé ----------
function montarTopo(usuario) {
  const el = document.getElementById("topo");
  if (!el) return;
  const acoes = usuario
    ? `<a class="btn texto" href="/conta/">Minha conta</a><a class="btn primario" href="/app/">Analisar<span class="so-pc">&nbsp;contrato</span></a>`
    : `<a class="btn texto" href="/entrar/">Entrar</a><a class="btn primario" href="/criar-conta/">Criar conta<span class="so-pc">&nbsp;grátis</span></a>`;
  el.className = "topo";
  el.innerHTML = `<div class="wrap">
    <a class="logo" href="/">${LOGO}<span>Lupa<small>de contratos</small></span></a>
    <nav class="menu" aria-label="Principal"><a href="/#como">Como funciona</a><a href="/precos/">Preços</a><a href="/#duvidas">Dúvidas</a><a href="/sobre/">Quem somos</a></nav>
    <div class="acoes">${acoes}</div>
  </div>`;
}

function montarRodape() {
  const el = document.getElementById("rodape");
  if (!el) return;
  el.className = "rodape";
  el.innerHTML = `<div class="wrap">
    <div class="colunas">
      <div>
        <a class="logo" href="/">${LOGO}<span>Lupa<small>de contratos</small></span></a>
        <p style="margin-top:12px;max-width:34ch">Leitura de contratos para quem não tem advogado na empresa. A Lupa ajuda a entender, mas não substitui um advogado.</p>
      </div>
      <div><h4>Produto</h4><ul><li><a href="/app/">Analisar contrato</a></li><li><a href="/precos/">Preços</a></li><li><a href="/#como">Como funciona</a></li></ul></div>
      <div><h4>Conta</h4><ul><li><a href="/entrar/">Entrar</a></li><li><a href="/criar-conta/">Criar conta</a></li><li><a href="/conta/">Minha conta</a></li></ul></div>
      <div><h4>Ajuda</h4><ul><li><a href="/sobre/">Quem somos</a></li><li><a href="/#duvidas">Dúvidas frequentes</a></li><li><a href="/contato/">Contato</a></li><li><a href="/termos.html">Termos de Uso</a></li><li><a href="/privacidade.html">Privacidade</a></li></ul></div>
    </div>
    <div class="base"><span>[RAZÃO SOCIAL], CNPJ [NÚMERO]</span><span>Pagamentos processados pelo Mercado Pago</span></div>
  </div>`;
}

// ---------- anti-robô (Cloudflare Turnstile) ----------
function carregarScript(src) {
  return new Promise((ok, falha) => { const s = document.createElement("script"); s.src = src; s.async = true; s.onload = ok; s.onerror = falha; document.head.appendChild(s); });
}
let turnstilePronto;
// Mostra a caixinha no elemento e devolve { token(), reset() }. Sem chave configurada, não mostra nada.
async function robo(lugar) {
  const c = await config();
  let token = "", id = null;
  const controle = { token: () => token, reset() { token = ""; if (id !== null) window.turnstile?.reset(id); }, ativo: Boolean(c.turnstileSiteKey) };
  if (!c.turnstileSiteKey || !lugar) return controle;
  turnstilePronto ??= carregarScript("https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit");
  try {
    await turnstilePronto;
    id = turnstile.render(lugar, { sitekey: c.turnstileSiteKey, language: "pt-br", callback: t => { token = t; }, "expired-callback": () => { token = ""; } });
  } catch { lugar.textContent = "Não deu para carregar a proteção contra robôs. Recarregue a página."; }
  return controle;
}

// ---------- Google ----------
let googlePronto;
async function botaoGoogle(lugar, aoEntrar, aoErrar) {
  const c = await config();
  if (!lugar) return false;
  if (!c.googleClientId) { lugar.hidden = true; return false; }
  googlePronto ??= carregarScript("https://accounts.google.com/gsi/client").then(() => true).catch(() => false);
  if (!(await googlePronto)) { lugar.hidden = true; return false; }
  google.accounts.id.initialize({
    client_id: c.googleClientId,
    callback: async r => {
      try { aoEntrar(await api("/api/entrar/google", { credential: r.credential })); }
      catch (e) { aoErrar?.(e); }
    }
  });
  google.accounts.id.renderButton(lugar, { text: "continue_with", locale: "pt-BR", shape: "rectangular", size: "large", width: Math.min(lugar.clientWidth || 360, 400) });
  return true;
}

// ---------- avisos em formulários ----------
function aviso(el, tipo, html) {
  if (!el) return;
  if (!html) { el.hidden = true; el.innerHTML = ""; return; }
  el.className = "aviso " + tipo; el.innerHTML = html; el.hidden = false;
}

// Botão "Mostrar" nos campos de senha.
function olhoSenha() {
  document.querySelectorAll("[data-olho]").forEach(b => {
    const campo = document.getElementById(b.dataset.olho);
    b.addEventListener("click", () => { const ver = campo.type === "password"; campo.type = ver ? "text" : "password"; b.textContent = ver ? "Esconder" : "Mostrar"; b.setAttribute("aria-pressed", ver); });
  });
}

// Botão ocupado enquanto espera o servidor.
async function ocupado(botao, texto, fn) {
  const antes = botao.textContent; botao.disabled = true; botao.textContent = texto;
  try { return await fn(); } finally { botao.disabled = false; botao.textContent = antes; }
}

// ---------- planos em formato de cupom (página de preços e página inicial) ----------
function planos(lugar, produtos, usuario) {
  if (!lugar || !produtos?.avulsa) return;
  const { avulsa, pacote, mensal } = produtos;
  const botao = (id, texto, destaque) => usuario
    ? `<button class="btn ${destaque ? "primario" : ""}" data-comprar="${id}">${texto}</button>`
    : `<a class="btn ${destaque ? "primario" : ""}" href="${comVoltar("/criar-conta/", "/precos/")}">${texto}</a>`;
  const item = (titulo, valor, desc, acao, extra = "") => `
    <div class="item ${extra ? "destaque" : ""}">${extra}
      <div class="linha"><h3>${titulo}</h3><span class="pontos" aria-hidden="true"></span><span class="valor">${valor}</span></div>
      <p class="desc">${desc}</p>${acao}
    </div>`;
  const cadaMensal = preco(Math.round(mensal.centavos / mensal.creditos));
  const hoje = new Date().toLocaleDateString("pt-BR");
  lugar.innerHTML = `<div class="cupom">
    <div class="cab"><span>LUPA DE CONTRATOS</span><span>Tabela de preços, ${hoje}</span></div>
    ${item("Primeira análise", "R$ 0,00", "Os 3 pontos mais graves do contrato, explicados, com o que pedir para mudar. Sem cartão.",
      `<a class="btn" href="${usuario ? "/app/" : "/criar-conta/"}">${usuario ? "Analisar contrato" : "Criar conta grátis"}</a>`)}
    ${item("Análise avulsa", preco(avulsa.centavos), "Todos os pontos encontrados, em contratos de até 25 páginas. Pix, cartão ou boleto.", botao("avulsa", "Comprar 1 análise"))}
    ${item(`Pacote com ${pacote.creditos}`, preco(pacote.centavos), `${preco(pacote.centavos / pacote.creditos)} por análise. Não vence: use quando precisar.`, botao("pacote", "Comprar pacote"))}
    ${item("Plano mensal", preco(mensal.centavos), `${mensal.creditos} análises por mês. As que sobram passam para o mês seguinte. Cancele quando quiser.`,
      botao("mensal", "Assinar", true), `<span class="selo carimbo alto">${cadaMensal} por análise</span>`)}
    <p class="total">Preços em reais. Pagamento pelo Mercado Pago: a Lupa não vê nem guarda os dados do seu cartão.</p>
  </div>`;
  lugar.addEventListener("click", async e => {
    const b = e.target.closest("[data-comprar]");
    if (!b) return;
    const msg = document.getElementById("avisoPlanos");
    try {
      await ocupado(b, "Abrindo pagamento…", async () => { const { url } = await api("/api/pagamento/comprar", { produto: b.dataset.comprar }); location.href = url; });
    } catch (err) { aviso(msg, "erro", esc(err.message)); msg?.scrollIntoView({ block: "center", behavior: "smooth" }); }
  });
}

async function iniciar() {
  montarRodape();
  const precisaUsuario = document.getElementById("topo");
  montarTopo(null);
  if (precisaUsuario && !window.LupaLocal) montarTopo(await eu());
}

window.Lupa = { esc, preco, api, config, eu, voltarPara, comVoltar, robo, botaoGoogle, aviso, olhoSenha, ocupado, planos, montarTopo, LOGO };
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
