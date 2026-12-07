// Login com Google e sessão por cookie assinado. Tudo com o WebCrypto do próprio Worker.

const b64url = {
  paraBytes(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); return Uint8Array.from(atob(s + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0)); },
  deBytes(b) { return btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
};
const texto = s => new TextEncoder().encode(s);

// ---------- conferir o "crachá" (ID token) que o Google entrega depois do login ----------
let chavesGoogle = null, chavesValidade = 0;
async function buscarChavesGoogle() {
  if (chavesGoogle && Date.now() < chavesValidade) return chavesGoogle;
  const r = await fetch("https://www.googleapis.com/oauth2/v3/certs");
  if (!r.ok) throw new Error("Não deu para falar com o Google agora.");
  chavesGoogle = (await r.json()).keys;
  chavesValidade = Date.now() + 60 * 60 * 1000;
  return chavesGoogle;
}

export async function verificarTokenGoogle(token, clientId) {
  if (!clientId) throw new Error("Falta configurar GOOGLE_CLIENT_ID.");
  const [h, p, s] = String(token || "").split(".");
  if (!h || !p || !s) throw new Error("Login inválido.");
  const cabecalho = JSON.parse(new TextDecoder().decode(b64url.paraBytes(h)));
  const dados = JSON.parse(new TextDecoder().decode(b64url.paraBytes(p)));
  const jwk = (await buscarChavesGoogle()).find(k => k.kid === cabecalho.kid);
  if (cabecalho.alg !== "RS256" || !jwk) throw new Error("Login inválido.");
  const chave = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", chave, b64url.paraBytes(s), texto(`${h}.${p}`));
  const agora = Date.now() / 1000;
  if (!ok || dados.aud !== clientId || !["accounts.google.com", "https://accounts.google.com"].includes(dados.iss)
      || dados.exp < agora || !dados.sub || !dados.email || dados.email_verified === false) throw new Error("Login inválido.");
  return { googleId: dados.sub, email: dados.email, nome: dados.name || "" };
}

// ---------- sessão da Lupa: cookie "id.versao.validade.assinatura" ----------
// A versão vem do banco (usuarios.sessao_versao): ao trocar a senha ela muda e as outras sessões caem.
const COOKIE = "lupa_sessao";
const DURACAO = 30 * 24 * 60 * 60; // 30 dias

async function chaveHmac(segredo) {
  if (!segredo || segredo.length < 16) throw new Error("Falta o segredo SESSAO_SEGREDO (pelo menos 16 caracteres).");
  return crypto.subtle.importKey("raw", texto(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function cookieDeSessao(usuarioId, versao, segredo, seguro = true) {
  const valor = `${usuarioId}.${versao}.${Math.floor(Date.now() / 1000) + DURACAO}`;
  const ass = await crypto.subtle.sign("HMAC", await chaveHmac(segredo), texto(valor));
  return `${COOKIE}=${valor}.${b64url.deBytes(ass)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${DURACAO}${seguro ? "; Secure" : ""}`;
}

export const cookieDeSaida = (seguro = true) => `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${seguro ? "; Secure" : ""}`;

// Devolve { id, versao } ou null. Quem chama confere a versão no banco.
export async function lerSessao(request, segredo) {
  const m = (request.headers.get("Cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return null;
  const [id, versao, validade, ass] = m[1].split(".");
  if (!id || !versao || !validade || !ass || Number(validade) < Date.now() / 1000) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await chaveHmac(segredo), b64url.paraBytes(ass), texto(`${id}.${versao}.${validade}`));
    return ok ? { id: Number(id), versao: Number(versao) } : null;
  } catch { return null; }
}
