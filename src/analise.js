// Leitura do contrato por partes, em paralelo, e junção sem repetidos.
// Este arquivo não sabe qual IA está sendo usada: recebe uma função `perguntar(prompt)`
// que devolve { nivel, resumo, pontos }.

export const TAM_PARTE = 4000;        // caracteres por parte (mais ou menos uma página)
export const MAX_CARACTERES = 100000; // ~25 páginas; o plano grátis da Cloudflare limita os pedidos por análise
export const MAX_PONTOS = 25;
export const PONTOS_GRATIS = 3;       // a análise grátis mostra só os 3 pontos mais graves

const LISTA_RISCOS = `- multas altas, juros ou multas diárias, cobranças sem aviso;
- renovação automática, aviso prévio longo, rescisão ou alteração só de um lado (escopo, preço, contatos);
- pagamento muito demorado, aceite "a critério" de uma parte, compensação ou suspensão de pagamento;
- preço congelado por muito tempo (sem reajuste) ou reajuste decidido só por uma parte;
- não concorrência, exclusividade, sigilo eterno, cessão de propriedade intelectual (inclusive de criações anteriores);
- isenção de responsabilidade de uma parte e responsabilidade ilimitada da outra;
- uso de dados pessoais sem limite (LGPD), renúncia a direitos (trabalhistas, de consumidor, de imagem, de privacidade);
- declaração de que não existe vínculo de emprego, quando o contrato tem cara de emprego (horário, chefe, exclusividade);
- assinatura eletrônica sem comprovação (sem IP, certificado ou registro de auditoria) ou que a empresa pode atribuir à pessoa: risco de fraude, trate como risco alto;
- foro em outra cidade, arbitragem paga só por uma das partes, qualquer coisa que dificulte se defender;
- custos, equipamentos ou disponibilidade (fim de semana, feriado) jogados só para uma parte;
- cessão do contrato a terceiros sem concordância.`;

const FORMATO = `Responda SOMENTE com JSON neste formato:
{"nivel":"alto"|"medio"|"baixo","resumo":"uma ou duas frases simples","pontos":[{"trecho":"cópia EXATA de um pedaço curto do contrato","risco":"alto"|"atencao","titulo":"até 7 palavras","explicacao":"uma frase simples, com números quando der","pedir":"o que pedir para mudar"}]}
Use português simples, sem juridiquês. Se não houver nada, devolva "pontos":[].`;

export function pedidoParte(texto, n, total) {
  return `Você é um assistente que lê contratos para donos de pequenos negócios e MEIs no Brasil, que não são advogados.
Abaixo está a PARTE ${n} de ${total} de um contrato. As outras partes estão sendo lidas por outros assistentes.
Leia esta parte inteira, palavra por palavra, até a última linha, e aponte TODAS as cláusulas dela que podem prejudicar quem vai assinar (a parte mais fraca).
Não aponte coisas que podem estar em outras partes (por exemplo, anexos ou cláusulas que não aparecem aqui).
Seja preciso: não use "total", "sempre" ou "sem seu conhecimento" se o texto traz ressalva ("quando aplicável", "salvo", "mediante aviso"). Se o contrato diz que a pessoa recebeu e leu um documento, não afirme que ela não teve acesso: aponte o risco de ficar presa a algo que talvez não tenha lido.
Aponte também erros do próprio documento nesta parte: prazos que não somam, campos em branco ou de modelo (como [INDICAR...] ou XXXX) e dados que não batem.
Procure principalmente:
${LISTA_RISCOS}
${FORMATO}
No máximo 8 pontos, os mais graves primeiro. Não deixe de fora nenhum risco alto.

PARTE ${n} DE ${total}:
"""
${texto}
"""`;
}

export function pedidoChecagem(texto) {
  return `Você confere contratos para donos de pequenos negócios e MEIs no Brasil, que não são advogados.
Outros assistentes já estão lendo o contrato por partes. A sua tarefa é uma CHECAGEM FINAL do contrato inteiro, procurando só estes pontos, que costumam passar despercebidos:
1. Foro em outra cidade, ou arbitragem (principalmente se for cara ou paga só por um lado).
2. Assinatura eletrônica sem comprovação (sem IP, certificado ou registro de auditoria), ou que uma parte pode atribuir à outra: risco alto de fraude.
3. Anexos, documentos ou políticas citados que não estão no texto, ou que uma parte pode mudar sozinha.
4. Reajuste: preço congelado por muito tempo (por exemplo, 12 meses ou mais sem reajuste), ou reajuste decidido só por uma parte.
5. Vínculo de emprego: declaração de que não há vínculo, renúncia a direitos trabalhistas, ou regras com cara de emprego (horário fixo, chefe, exclusividade).
6. Remissão errada: cláusula que manda ver outra cláusula que não existe ou que fala de outro assunto.
Para cada um que aparecer e puder prejudicar quem assina (a parte mais fraca), crie um ponto. Se um item não aparecer, não invente.
Dê também o nível geral do contrato INTEIRO (considerando todos os riscos, não só estes) e um resumo geral dele.
${FORMATO}
No máximo 8 pontos.

CONTRATO:
"""
${texto}
"""`;
}

// ---------- dividir em partes, sempre entre cláusulas ----------
const INICIO_CLAUSULA = /^\s*(cl[áa]usula\b|cap[íi]tulo\b|se[çc][ãa]o\b|anexo\b|par[áa]grafo\b|§|\d+(\.\d+)*\s*[.)\-–:]?\s+\S)/i;

export function dividirEmPartes(texto) {
  // 1) blocos: um bloco começa em cada linha em branco ou em cada linha que abre uma cláusula
  const blocos = []; let atual = "";
  for (const linha of texto.split("\n")) {
    if ((linha.trim() === "" || INICIO_CLAUSULA.test(linha)) && atual.trim()) { blocos.push(atual); atual = ""; }
    atual += linha + "\n";
  }
  if (atual.trim()) blocos.push(atual);
  // 2) bloco gigante (contrato colado sem quebras de linha): corta no fim das frases
  const pedacos = [];
  for (const b of blocos) {
    if (b.length <= TAM_PARTE) { pedacos.push(b); continue; }
    let s = "";
    for (const frase of b.split(/(?<=[.;:])\s+/)) {
      if (s && s.length + frase.length > TAM_PARTE) { pedacos.push(s); s = ""; }
      s += frase + " ";
    }
    if (s.trim()) pedacos.push(s);
  }
  // 3) junta os pedaços em partes de até TAM_PARTE. Cada parte nova repete o último pedaço
  //    da anterior, para nada se perder na emenda (os repetidos saem depois).
  const partes = []; let parte = [], tam = 0;
  for (const p of pedacos) {
    if (parte.length && tam + p.length > TAM_PARTE) {
      partes.push(parte.join(""));
      const ultimo = parte[parte.length - 1];
      parte = ultimo.length < 800 ? [ultimo] : []; tam = parte.join("").length;
    }
    parte.push(p); tam += p.length;
  }
  if (parte.length) partes.push(parte.join(""));
  return partes.map(p => p.trim()).filter(Boolean);
}

// ---------- achar um trecho no contrato (tolera maiúsculas e espaços diferentes) ----------
export function localizar(texto, trecho) {
  trecho = String(trecho || "").trim();
  if (trecho.length < 4) return null;
  const i = texto.indexOf(trecho);
  if (i >= 0) return { ini: i, fim: i + trecho.length };
  const palavras = trecho.split(/\s+/).map(p => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  for (const n of [palavras.length, 10, 6]) {
    if (n > palavras.length) continue;
    const m = new RegExp(palavras.slice(0, n).join("\\s+"), "i").exec(texto);
    if (m) return { ini: m.index, fim: m.index + m[0].length };
  }
  return null;
}

// ---------- rodar várias leituras ao mesmo tempo, com limite ----------
export async function emParalelo(tarefas, limite, aoTerminarUma = () => {}) {
  const res = new Array(tarefas.length); let proxima = 0;
  async function trabalhador() {
    while (proxima < tarefas.length) {
      const i = proxima++;
      try { res[i] = { ok: true, valor: await tarefas[i]() }; }
      catch (erro) { res[i] = { ok: false, erro }; }
      aoTerminarUma();
    }
  }
  await Promise.all(Array.from({ length: Math.min(limite, tarefas.length) }, trabalhador));
  return res;
}

// ---------- juntar os resultados sem repetir ----------
const PESO = { alto: 2, atencao: 1 };
export const ORDEM_NIVEL = ["baixo", "medio", "alto"];
const semAcento = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function parecido(a, b) { // quantas palavras importantes os dois títulos têm em comum (0 a 1)
  const pa = new Set(semAcento(a).match(/[a-z0-9]{4,}/g) || []), pb = new Set(semAcento(b).match(/[a-z0-9]{4,}/g) || []);
  if (!pa.size || !pb.size) return 0;
  let comum = 0; pa.forEach(w => pb.has(w) && comum++);
  return comum / (pa.size + pb.size - comum);
}

function mesmoPonto(a, b) {
  if (a.pos && b.pos) {
    if (a.pos.ini < b.pos.fim && b.pos.ini < a.pos.fim) return true; // grifam o mesmo pedaço
    const distancia = Math.max(a.pos.ini, b.pos.ini) - Math.min(a.pos.fim, b.pos.fim);
    return distancia < 300 && parecido(a.titulo, b.titulo) >= 0.4;    // mesma cláusula, mesmo assunto
  }
  const ta = semAcento(a.trecho), tb = semAcento(b.trecho);
  return parecido(a.titulo, b.titulo) >= 0.6 || (ta.length > 10 && tb.length > 10 && (ta.includes(tb) || tb.includes(ta)));
}

const textoCurto = (v, max) => String(v ?? "").slice(0, max);

export function juntar(resultados, texto) {
  const finais = [];
  for (const r of resultados) for (const p of r.pontos) {
    if (!p || !p.titulo) continue;
    const ponto = {
      trecho: textoCurto(p.trecho, 600), titulo: textoCurto(p.titulo, 120),
      explicacao: textoCurto(p.explicacao, 600), pedir: textoCurto(p.pedir, 400),
      risco: p.risco === "alto" ? "alto" : "atencao", pos: localizar(texto, p.trecho)
    };
    const igual = finais.find(q => mesmoPonto(ponto, q));
    if (!igual) finais.push(ponto);
    else if (PESO[ponto.risco] > PESO[igual.risco]) Object.assign(igual, ponto); // fica a versão mais grave
  }
  // mais graves primeiro; empatou, na ordem em que aparecem no contrato
  finais.sort((a, b) => PESO[b.risco] - PESO[a.risco] || (a.pos ? a.pos.ini : 1e9) - (b.pos ? b.pos.ini : 1e9));
  return finais.slice(0, MAX_PONTOS).map(({ pos, ...p }) => p);
}

export function lerJSON(t) {
  const m = String(t).match(/\{[\s\S]*\}/);
  const d = JSON.parse(m ? m[0] : t);
  return { nivel: ORDEM_NIVEL.includes(d.nivel) ? d.nivel : "medio", resumo: String(d.resumo || ""), pontos: Array.isArray(d.pontos) ? d.pontos.slice(0, 14) : [] };
}

// ---------- a análise completa ----------
export async function analisar(texto, perguntar, simultaneas = 3, aoProgresso = () => {}) {
  const partes = dividirEmPartes(texto);
  const tarefas = [
    () => perguntar(pedidoChecagem(texto)), // a checagem final vai primeiro: ela também dá o resumo
    ...partes.map((p, i) => () => perguntar(pedidoParte(p, i + 1, partes.length)))
  ];
  let prontas = 0;
  aoProgresso(0, tarefas.length);
  const res = await emParalelo(tarefas, simultaneas, () => aoProgresso(++prontas, tarefas.length));
  const certos = res.filter(r => r.ok).map(r => r.valor);
  if (!certos.length) throw res[0].erro;
  const pontos = juntar(certos, texto);
  let nivel = certos.reduce((n, r) => ORDEM_NIVEL.indexOf(r.nivel) > ORDEM_NIVEL.indexOf(n) ? r.nivel : n, "baixo");
  if (nivel === "baixo" && pontos.some(p => p.risco === "alto")) nivel = "medio";
  const resumo = (res[0].ok && res[0].valor.resumo) || certos.find(r => r.nivel === nivel)?.resumo || certos[0].resumo;
  return { nivel, resumo: textoCurto(resumo, 600), pontos, partes: partes.length, falhas: res.filter(r => !r.ok).length, leituras: tarefas.length };
}

// Versão grátis: só os pontos mais graves vão para o navegador. Os outros nunca saem do
// servidor; o navegador recebe apenas quantos são (para mostrar "mais X pontos").
export function cortarParaGratis(resultado) {
  return { ...resultado, pontos: resultado.pontos.slice(0, PONTOS_GRATIS), ocultos: Math.max(0, resultado.pontos.length - PONTOS_GRATIS) };
}
