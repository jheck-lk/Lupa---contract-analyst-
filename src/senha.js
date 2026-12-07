// Senhas, códigos de confirmação e e-mails normalizados.
const texto = s => new TextEncoder().encode(s);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const deHex = h => Uint8Array.from(h.match(/../g).map(x => parseInt(x, 16)));

// PBKDF2-SHA256 com 100.000 rodadas (o máximo que o Worker aceita) e sal aleatório.
const RODADAS = 100000;
async function derivar(senha, sal, rodadas) {
  const chave = await crypto.subtle.importKey("raw", texto(senha), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: sal, iterations: rodadas }, chave, 256);
}

export async function gerarHashSenha(senha) {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${RODADAS}$${hex(sal)}$${hex(await derivar(senha, sal, RODADAS))}`;
}

export async function conferirSenha(senha, guardado) {
  const [alg, rodadas, sal, hash] = String(guardado || "").split("$");
  if (alg !== "pbkdf2" || !hash) return false;
  const calculado = hex(await derivar(senha, deHex(sal), Number(rodadas)));
  if (calculado.length !== hash.length) return false;
  let dif = 0; for (let i = 0; i < hash.length; i++) dif |= calculado.charCodeAt(i) ^ hash.charCodeAt(i); // comparação em tempo constante
  return dif === 0;
}

export function senhaFraca(senha) {
  senha = String(senha || "");
  if (senha.length < 8) return "A senha precisa ter pelo menos 8 caracteres.";
  if (senha.length > 200) return "A senha pode ter no máximo 200 caracteres.";
  if (/^(\d)\1+$|^12345678|^senha|^password/i.test(senha)) return "Essa senha é fácil de adivinhar. Escolha outra.";
  return null;
}

// Código para links de e-mail: o link leva o código; o banco guarda só o hash.
export function novoCodigo() { return hex(crypto.getRandomValues(new Uint8Array(32))); }
export async function hashCodigo(codigo) { return hex(await crypto.subtle.digest("SHA-256", texto(String(codigo)))); }

// Um e-mail por pessoa: sem maiúsculas e, no Gmail, sem pontos e sem "+algo".
export function normalizarEmail(email) {
  let [local, dominio] = String(email || "").trim().toLowerCase().split("@");
  if (!local || !dominio) return "";
  if (dominio === "gmail.com" || dominio === "googlemail.com") { local = local.split("+")[0].replace(/\./g, ""); dominio = "gmail.com"; }
  return `${local}@${dominio}`;
}

export const emailValido = email => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || "").trim()) && String(email).length <= 200;
