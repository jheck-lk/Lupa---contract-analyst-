// Os motores de IA. As chaves ficam só no servidor (segredos do Worker), nunca no navegador.
//
// Só planos PAGOS, porque o contrato traz dados pessoais (LGPD):
//  - "claude": API comercial da Anthropic; pelos termos comerciais, não treina com os dados.
//  - "gemini": API do Gemini COM FATURAMENTO ATIVADO (plano pago). No plano grátis o Google
//    usa o que é enviado para melhorar os produtos; por isso a chave tem que ser de um
//    projeto com faturamento ligado.
//  - "compativel": qualquer serviço no formato da OpenAI (/chat/completions), como
//    intermediários que cobram em real. Configure IA_URL (endereço base, terminando em /v1)
//    e IA_MODELO nas variáveis e a chave no segredo IA_CHAVE. Antes de usar, confirme que o
//    serviço não guarda nem usa os contratos. Ex.: Groq, IA_URL "https://api.groq.com/openai/v1".
// IA_PROVEDOR escolhe o principal; IA_RESERVA (opcional) é usado se o principal falhar.
import { lerJSON } from "./analise.js";

const espera = ms => new Promise(r => setTimeout(r, ms));
function erroCom(codigo, msg) { const e = new Error(msg); e.code = codigo; return e; }

// Modelo pequeno por padrão (a leitura por partes foi feita para ele).
const PADROES = {
  CLAUDE_MODELO: "claude-haiku-5-5",
  ANTHROPIC_URL: "https://api.anthropic.com", // ou o endereço de um intermediário no mesmo formato
  GEMINI_MODELO: "gemini-2.5-flash-lite",
  GEMINI_MODELO_RESERVA: "gemini-2.5-flash" // usado se o Google tirar o modelo acima do ar
};
const cfg = (env, nome) => env[nome] || PADROES[nome];

export function criarIA(env) {
  const provedor = env.IA_PROVEDOR || "claude";
  if (provedor === "falso") {
    if (env.MODO_DEV !== "1") throw new Error("A IA falsa só funciona em modo de desenvolvimento.");
    return { perguntar: iaFalsa, simultaneas: 4 };
  }
  const motores = { claude: p => perguntarClaude(env, p), gemini: p => perguntarGemini(env, p), compativel: p => perguntarCompativel(env, p) };
  const principal = motores[provedor];
  if (!principal) throw new Error(`IA_PROVEDOR desconhecido: ${provedor}`);
  const reserva = env.IA_RESERVA && env.IA_RESERVA !== provedor ? motores[env.IA_RESERVA] : null;
  const perguntar = reserva ? async p => { try { return await principal(p); } catch { return reserva(p); } } : principal;
  // Planos grátis (como o do Groq) têm limite de tokens por minuto: IA_SIMULTANEAS menor evita recusas.
  return { perguntar, simultaneas: Number(env.IA_SIMULTANEAS) || 4 };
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
    if ((r.status === 429 || r.status === 503) && tentativa < 2) { await espera(5000 * 2 ** tentativa); continue; }
    if (r.status === 429) throw erroCom("rate_limited", "Muitos pedidos agora.");
    throw new Error("O Gemini recusou o pedido (erro " + r.status + ").");
  }
}

async function perguntarClaude(env, prompt) {
  if (!env.ANTHROPIC_CHAVE) throw new Error("Falta o segredo ANTHROPIC_CHAVE no Worker.");
  for (let tentativa = 0; ; tentativa++) {
    const base = cfg(env, "ANTHROPIC_URL").replace(/\/+$/, "").replace(/\/v1$/, "");
    const cabecalhos = { "Content-Type": "application/json", "x-api-key": env.ANTHROPIC_CHAVE, "anthropic-version": "2023-06-01" };
    // Intermediários às vezes leem a chave no formato "Bearer"; a API oficial não precisa disso.
    if (base !== PADROES.ANTHROPIC_URL) cabecalhos.Authorization = "Bearer " + env.ANTHROPIC_CHAVE;
    const r = await fetch(base + "/v1/messages", {
      method: "POST",
      headers: cabecalhos,
      body: JSON.stringify({ model: cfg(env, "CLAUDE_MODELO"), max_tokens: 4000, messages: [{ role: "user", content: prompt }] })
    });
    if (r.ok) { const d = await r.json(); return lerJSON(d.content?.find(c => c.type === "text")?.text || ""); }
    if ((r.status === 429 || r.status === 529 || r.status === 503) && tentativa < 2) { await espera(5000 * 2 ** tentativa); continue; }
    if (r.status === 429) throw erroCom("rate_limited", "Muitos pedidos agora.");
    throw new Error("A IA recusou o pedido (erro " + r.status + ").");
  }
}

async function perguntarCompativel(env, prompt) {
  if (!env.IA_CHAVE) throw new Error("Falta o segredo IA_CHAVE no Worker.");
  if (!env.IA_URL || !env.IA_MODELO) throw new Error("Faltam IA_URL e IA_MODELO no wrangler.toml.");
  const url = env.IA_URL.replace(/\/+$/, "") + "/chat/completions";
  for (let tentativa = 0; ; tentativa++) {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + env.IA_CHAVE },
      body: JSON.stringify({
        model: env.IA_MODELO, max_tokens: 8000, messages: [{ role: "user", content: prompt }],
        // Modelos que "pensam" antes de responder (como o gpt-oss): IA_ESFORCO = "low", "medium" ou "high".
        ...(env.IA_ESFORCO ? { reasoning_effort: env.IA_ESFORCO } : {})
      })
    });
    if (r.ok) { const d = await r.json(); return lerJSON(d.choices?.[0]?.message?.content || ""); }
    if ((r.status === 429 || r.status === 502 || r.status === 503) && tentativa < 3) {
      const pede = Number(r.headers.get("retry-after")); // segundos, quando o serviço informa
      await espera(pede > 0 && pede <= 30 ? pede * 1000 + 500 : 5000 * 2 ** tentativa); continue;
    }
    if (r.status === 429) throw erroCom("rate_limited", "Muitos pedidos agora.");
    // Só o código do erro (ex.: invalid_api_key, model_not_found), nunca o texto da resposta.
    const motivo = await r.json().then(d => d?.error?.code || d?.error?.type, () => "");
    throw new Error("A IA recusou o pedido (erro " + r.status + (/^[a-z_]{3,40}$/.test(motivo || "") ? ", " + motivo : "") + ").");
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
