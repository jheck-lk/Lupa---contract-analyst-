// Conversa com o servidor e funções pequenas usadas em várias páginas.

export const preco = centavos => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\s/g, " ");

export async function api(caminho, corpo) {
  let r;
  try {
    r = await fetch(caminho, corpo === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
  } catch { throw Object.assign(new Error("Sem conexão com a internet. Confira e tente de novo."), { status: 0 }); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.mensagem || "Não deu para falar com o servidor. Tente de novo."), { codigo: d.erro, status: r.status });
  return d;
}

// Para onde voltar depois de entrar (só caminhos do próprio site).
export function voltarPara(padrao = "/app/") {
  const v = new URLSearchParams(location.search).get("voltar") || "";
  return /^\/(?!\/)[\w\-/?=&.#]*$/.test(v) ? v : padrao;
}
export const comVoltar = (caminho, destino) => `${caminho}?voltar=${encodeURIComponent(destino)}`;

const scripts = {};
export function carregarScript(src) {
  return (scripts[src] ??= new Promise((ok, falha) => {
    const s = document.createElement("script"); s.src = src; s.async = true; s.onload = ok; s.onerror = falha; document.head.appendChild(s);
  }));
}

export const dataBR = sqlite => new Date(sqlite.replace(" ", "T") + "Z").toLocaleDateString("pt-BR");
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
