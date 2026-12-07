import { test } from "node:test";
import assert from "node:assert/strict";
import { dividirEmPartes, juntar, localizar, analisar, cortarParaGratis, TAM_PARTE } from "../src/analise.js";

function contratoGrande(n = 30) {
  let t = "CONTRATO DE TESTE\n\n";
  for (let i = 1; i <= n; i++) t += `${i}. Cláusula ${i}. ` + "Texto comum sem perigo nenhum. ".repeat(12) + (i % 5 === 0 ? ` Multa de ${i}% ao dia.` : "") + "\n\n";
  return t;
}

test("divide entre cláusulas, sem partes maiores que o limite (com folga da emenda)", () => {
  const partes = dividirEmPartes(contratoGrande());
  assert.ok(partes.length > 1);
  for (const p of partes) {
    assert.ok(p.length <= TAM_PARTE + 800, `parte grande demais: ${p.length}`);
    assert.match(p, /^(CONTRATO|\d+\.)/, "toda parte começa no início de uma cláusula");
  }
});

test("nenhuma cláusula se perde", () => {
  const partes = dividirEmPartes(contratoGrande()).join("\n");
  for (let i = 1; i <= 30; i++) assert.ok(partes.includes(`${i}. Cláusula ${i}.`), `faltou a cláusula ${i}`);
});

test("contrato colado sem quebras de linha também é dividido", () => {
  const partes = dividirEmPartes(contratoGrande().replace(/\n/g, " "));
  assert.ok(partes.length > 1);
});

test("localizar tolera maiúsculas e espaços diferentes", () => {
  const t = "Fica eleito o foro   da comarca de\nManaus/AM.";
  assert.ok(localizar(t, "foro da Comarca de Manaus/AM"));
  assert.equal(localizar(t, "algo que não existe no texto"), null);
});

test("juntar tira repetidos e fica com a versão mais grave", () => {
  const texto = "7. Fica eleito o foro da comarca de Manaus/AM. 8. Multa de 50% do total.";
  const r = juntar([
    { pontos: [{ trecho: "foro da comarca de Manaus/AM", risco: "atencao", titulo: "Foro em outra cidade" }] },
    { pontos: [{ trecho: "Fica eleito o foro da comarca de Manaus/AM", risco: "alto", titulo: "Processo longe de você" },
               { trecho: "Multa de 50% do total", risco: "alto", titulo: "Multa alta" }] }
  ], texto);
  assert.equal(r.length, 2);
  assert.equal(r.find(p => p.titulo === "Processo longe de você").risco, "alto");
});

test("análise em paralelo junta tudo e a versão grátis esconde o resto", async () => {
  const perguntar = async prompt => {
    const corpo = prompt.split('"""')[1];
    const pontos = [...corpo.matchAll(/Multa de (\d+)%/g)].map(m => ({ trecho: m[0], risco: "alto", titulo: `Multa de ${m[1]} por cento` }));
    return { nivel: "alto", resumo: prompt.includes("CHECAGEM FINAL") ? "resumo geral" : "parte", pontos };
  };
  const r = await analisar(contratoGrande(), perguntar, 4);
  assert.equal(r.pontos.length, 6, "6 multas, sem repetidos");
  assert.equal(r.resumo, "resumo geral");
  assert.equal(r.falhas, 0);
  const g = cortarParaGratis(r);
  assert.equal(g.pontos.length, 3);
  assert.equal(g.ocultos, 3);
});

test("se uma leitura falha, as outras continuam e a falha é contada", async () => {
  let n = 0;
  const perguntar = async () => { if (n++ === 1) throw new Error("falhou"); return { nivel: "medio", resumo: "ok", pontos: [] }; };
  const r = await analisar(contratoGrande(), perguntar, 1);
  assert.equal(r.falhas, 1);
});
