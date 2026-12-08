// Tira o texto de um PDF ou de fotos do contrato, tudo no navegador da pessoa: o arquivo não é
// enviado a nenhum servidor. Só o texto final vai para a análise, como se tivesse sido colado.
// As bibliotecas são carregadas só quando alguém usa (o site continua leve para quem cola o texto).

// PDF com texto (gerado no computador). PDF escaneado não tem texto: aí o caminho é a foto.
export async function textoDoPdf(arquivo, aoProgresso = () => {}) {
  const pdfjs = await import("pdfjs-dist");
  const { default: worker } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const doc = await pdfjs.getDocument({ data: await arquivo.arrayBuffer() }).promise;
  const paginas = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const { items } = await (await doc.getPage(i)).getTextContent();
    paginas.push(items.map(t => t.str + (t.hasEOL ? "\n" : "")).join(""));
    aoProgresso(i, doc.numPages);
  }
  await (doc.destroy?.() ?? doc.cleanup?.());
  return limpar(paginas.join("\n\n"));
}

// Fotos (uma por página). Leva uns segundos por foto no celular.
export async function textoDasFotos(arquivos, aoProgresso = () => {}) {
  const { createWorker } = await import("tesseract.js");
  let atual = 0;
  const worker = await createWorker("por", 1, {
    workerPath: "/ocr/worker.min.js", corePath: "/ocr", langPath: "/ocr/lang",
    logger: m => { if (m.status === "recognizing text") aoProgresso(atual + 1, arquivos.length, m.progress); }
  });
  try {
    const paginas = [];
    for (; atual < arquivos.length; atual++) {
      aoProgresso(atual + 1, arquivos.length, 0);
      const { data } = await worker.recognize(arquivos[atual]);
      paginas.push(data.text);
    }
    return limpar(paginas.join("\n\n"));
  } finally { await worker.terminate(); }
}

// Junta palavras quebradas no fim da linha ("contra-\nto") e tira espaços e linhas em branco demais.
function limpar(t) {
  return t.replace(/(\p{L})-\n(\p{L})/gu, "$1$2").replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
