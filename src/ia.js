// Os motores de IA. A chave fica só no servidor (segredo do Worker), nunca no navegador.
//
// ATENÇÃO (LGPD): o plano GRÁTIS do Gemini usa o que é enviado para melhorar os produtos do
// Google e pode ter revisão humana. Use "gemini" só para testar com contratos INVENTADOS.
// Com clientes de verdade, use "claude" (API comercial: não treina com os dados).
import { lerJSON } from "./analise.js";

const espera = ms => new Promise(r => setTimeout(r, ms));
function erroCom(codigo, msg) { const e = new Error(msg); e.code = codigo; return e; }

// Modelos pequenos por padrão (a leitura por partes foi feita para eles).
const PADROES = {
  GEMINI_MODELO: "gemini-2.5-flash-lite",
  GEMINI_MODELO_RESERVA: "gemini-2.5-flash", // usado se o Google tirar o modelo acima do ar
  CLAUDE_MODELO: "claude-haiku-5-5"
};
const cfg = (env, nome) => env[nome] || PADROES[nome];

export function criarIA(env) {
  const provedor = env.IA_PROVEDOR || "gemini";
  if (provedor === "falso") {
    if (env.MODO_DEV !== "1") throw new Error("A IA falsa só funciona em modo de desenvolvimento.");
    return { perguntar: iaFalsa, simultaneas: 4 };
  }
  if (provedor === "claude") return { perguntar: p => perguntarClaude(env, p), simultaneas: 4 };
  return { perguntar: p => perguntarGemini(env, p), simultaneas: 3 }; // o Gemini grátis tem limite por minuto
}

async function perguntarGemini(env, prompt) {
  if (!env.GEMINI_CHAVE) throw new Error("Falta o segredo GEMINI_CHAVE no Worker.");
  let modelo = cfg(env, "GEMINI_MODELO");
  for (let tentativa = 0; ; tentativa++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_CHAVE },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } })
    });
    if (r.ok) { const d = await r.json(); return lerJSON(d.candidates?.[0]?.content?.parts?.[0]?.text || ""); }
    const reserva = cfg(env, "GEMINI_MODELO_RESERVA");
    if (r.status === 404 && modelo !== reserva) { modelo = reserva; continue; }
    if ((r.status === 429 || r.status === 503) && tentativa < 2) { await espera(10000 * 2 ** tentativa); continue; }
    if (r.status === 429) throw erroCom("rate_limited", "Muitos pedidos agora.");
    throw new Error("O Gemini recusou o pedido (erro " + r.status + ").");
  }
}

async function perguntarClaude(env, prompt) {
  if (!env.ANTHROPIC_CHAVE) throw new Error("Falta o segredo ANTHROPIC_CHAVE no Worker.");
  for (let tentativa = 0; ; tentativa++) {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": env.ANTHROPIC_CHAVE, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: cfg(env, "CLAUDE_MODELO"), max_tokens: 4000, messages: [{ role: "user", content: prompt }] })
    });
    if (r.ok) { const d = await r.json(); return lerJSON(d.content?.find(c => c.type === "text")?.text || ""); }
    if ((r.status === 429 || r.status === 529 || r.status === 503) && tentativa < 2) { await espera(5000 * 2 ** tentativa); continue; }
    if (r.status === 429) throw erroCom("rate_limited", "Muitos pedidos agora.");
    throw new Error("A IA recusou o pedido (erro " + r.status + ").");
  }
}

// IA de mentira para testar sem gastar nada: aponta toda "multa de N%" e todo foro.
async function iaFalsa(prompt) {
  await espera(100);
  const corpo = prompt.split('"""')[1] || "";
  const checagem = prompt.includes("CHECAGEM FINAL");
  const pontos = [];
  for (const m of corpo.matchAll(/multa de (\d+)%/gi)) pontos.push({ trecho: m[0], risco: "alto", titulo: `Multa de ${m[1]}% muito alta`, explicacao: "Exemplo da IA de teste.", pedir: "Multa menor." });
  const foro = corpo.match(/foro da comarca de [^.\n]+/i);
  if (foro) pontos.push({ trecho: foro[0], risco: checagem ? "atencao" : "alto", titulo: "Processo em outra cidade", explicacao: "Exemplo da IA de teste.", pedir: "Foro na sua cidade." });
  return { nivel: pontos.length ? "alto" : "baixo", resumo: checagem ? "Resumo de teste (IA falsa)." : "parte", pontos };
}
