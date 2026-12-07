// Gera a versão de teste da Lupa para rodar dentro do Claude (artefato), num arquivo só.
// Nela a análise usa o Claude da própria conta de quem abre: sem servidor, sem login,
// sem créditos e sem custo de API. Serve para os testes manuais com contratos reais.
//
// Uso: node scripts/artefato.mjs   →   gera dist/lupa-artefato.html
import fs from "node:fs";

const ler = f => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
let html = ler("public/app/index.html");
const css = ler("public/estilo.css");
const analise = ler("src/analise.js").replace(/^export /gm, "");

function trocar(de, para) {
  if (!html.includes(de)) throw new Error("Não achei no app: " + de);
  html = html.replace(de, para);
}

trocar('<link rel="stylesheet" href="/estilo.css">', `<style>\n${css}</style>`);
trocar('<title>Analisar contrato | Lupa de contratos</title>', "<title>Lupa de contratos (teste)</title>");
// No artefato não há site em volta: sem menu, sem rodapé com links, sem login.
trocar('<script src="/js/comum.js" defer></script>', "");
trocar('<link rel="icon" href="/favicon.svg">', "");
trocar('<header id="topo"></header>', `<header class="topo"><div class="wrap"><span class="logo"><svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="#ffd93d" stroke="#101828" stroke-width="2.4"/><path d="M18.5 18.5 25 25" stroke="#101828" stroke-width="3.2" stroke-linecap="round"/></svg><span>Lupa de contratos</span></span></div></header>`);
trocar('<footer id="rodape"></footer>', "");

const motor = `<script>
{
${analise}
let sample = null;
async function pegarSample() {
  if (sample) return sample;
  for (let i = 0; i < 20 && !window.claude?.use; i++) await new Promise(r => setTimeout(r, 250));
  if (!window.claude?.use) throw Object.assign(new Error("Abra esta página dentro do Claude."), { code: "not_granted" });
  sample = await window.claude.use("sample");
  if (!sample) throw Object.assign(new Error("Sem permissão para usar o Claude aqui."), { code: "not_granted" });
  return sample;
}
window.LupaLocal = {
  async analisar(texto, aoProgresso) {
    const s = await pegarSample();
    const perguntar = async prompt => lerJSON((await s(prompt, { modelTier: "quick" })).text);
    return analisar(texto.slice(0, MAX_CARACTERES), perguntar, 4, aoProgresso);
  }
};
}
</script>
`;
const i = html.lastIndexOf("<script>");
html = html.slice(0, i) + motor + html.slice(i);

fs.mkdirSync(new URL("../dist/", import.meta.url), { recursive: true });
fs.writeFileSync(new URL("../dist/lupa-artefato.html", import.meta.url), html);
console.log("Gerado: dist/lupa-artefato.html (" + Math.round(html.length / 1024) + " KB)");
