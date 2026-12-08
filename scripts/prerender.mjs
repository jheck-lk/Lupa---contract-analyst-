// Depois do vite build: grava uma versão pronta (HTML com o texto) de cada guia, para o
// Google ler sem rodar JavaScript. O React assume a página quando carrega.
// Grava também o sitemap; SITE_URL troca o endereço (ex.: quando tiver domínio próprio).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { GUIAS, htmlDoGuia, htmlDaLista, TITULO_LISTA, DESCRICAO_LISTA } from "../site/src/guias.js";

const base = readFileSync("build/index.html", "utf8");
const esc = t => t.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function gravar(caminho, titulo, descricao, html) {
  const pagina = base
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(titulo)} | Lupa de contratos</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(descricao)}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(titulo)}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(descricao)}">`)
    .replace('<div id="raiz"></div>', `<div id="raiz"><main class="wrap texto-longo">${html}</main></div>`);
  if (pagina === base) throw new Error("index.html mudou: não achei onde colocar o guia.");
  mkdirSync(`build${caminho}`, { recursive: true });
  writeFileSync(`build${caminho}index.html`, pagina);
}

gravar("/guias/", TITULO_LISTA, DESCRICAO_LISTA, htmlDaLista());
for (const g of GUIAS) gravar(`/guias/${g.slug}/`, g.titulo, g.descricao, htmlDoGuia(g));

const site = (process.env.SITE_URL || "https://lupa.lupacontratos.workers.dev").replace(/\/+$/, "");
const caminhos = ["/", "/precos/", "/app/", "/sobre/", "/guias/", ...GUIAS.map(g => `/guias/${g.slug}/`)];
writeFileSync("build/robots.txt", "User-agent: *\nDisallow: /api/\nDisallow: /conta/\n" + (site ? `Sitemap: ${site}/sitemap.xml\n` : ""));
if (site) writeFileSync("build/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${caminhos.map(c => `<url><loc>${site}${c}</loc></url>`).join("\n")}\n</urlset>\n`);
console.log(`Guias prontos: ${GUIAS.length + 1} páginas${site ? " e sitemap" : " (sem sitemap: defina SITE_URL)"}.`);
