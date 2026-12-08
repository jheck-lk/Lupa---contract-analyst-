// Gera a versão de teste da Lupa para rodar dentro do Claude (artefato), num arquivo só.
// Nela a análise usa o Claude da própria conta de quem abre: sem servidor, sem login,
// sem créditos e sem custo de API. Serve para os testes manuais com contratos reais.
//
// Uso: npm run artefato   →   gera dist/lupa-artefato.html
import fs from "node:fs";
import { build } from "vite";
import react from "@vitejs/plugin-react";

const raiz = new URL("../", import.meta.url).pathname;
const saida = raiz + "dist/artefato/";

await build({
  root: raiz + "site",
  configFile: false,
  logLevel: "warn",
  plugins: [react()],
  build: { outDir: saida, emptyOutDir: true, modulePreload: false, cssCodeSplit: false, rollupOptions: { input: raiz + "site/artefato.html" } }
});

// Junta o JavaScript e o CSS dentro do HTML.
let html = fs.readFileSync(saida + "artefato.html", "utf8");
const embutir = (texto, para) => html.split(texto).join(para);
for (const [tag, arquivo] of [...html.matchAll(/<script type="module" crossorigin src="(\/assets\/[^"]+\.js)"><\/script>/g)].map(m => [m[0], m[1]]))
  html = embutir(tag, `<script type="module">\n${fs.readFileSync(saida + arquivo.slice(1), "utf8").replace(/<\/script/g, "<\\/script")}\n</script>`);
for (const [tag, arquivo] of [...html.matchAll(/<link rel="stylesheet" crossorigin href="(\/assets\/[^"]+\.css)">/g)].map(m => [m[0], m[1]]))
  html = embutir(tag, `<style>\n${fs.readFileSync(saida + arquivo.slice(1), "utf8")}\n</style>`);
if (/src="\/assets|href="\/assets/.test(html)) throw new Error("Sobrou arquivo de fora no artefato.");

fs.writeFileSync(raiz + "dist/lupa-artefato.html", html);
fs.rmSync(saida, { recursive: true });
console.log("Gerado: dist/lupa-artefato.html (" + Math.round(html.length / 1024) + " KB)");
