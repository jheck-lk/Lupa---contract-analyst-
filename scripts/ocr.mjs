// Copia para build/ocr/ os arquivos que leem foto de contrato no próprio navegador (tesseract.js):
// o worker, o motor (WebAssembly) e o português. Servidos pelo próprio site: nada vai para outro servidor.
import { copyFileSync, mkdirSync, readdirSync } from "node:fs";

mkdirSync("build/ocr/lang", { recursive: true });
copyFileSync("node_modules/tesseract.js/dist/worker.min.js", "build/ocr/worker.min.js");
for (const f of readdirSync("node_modules/tesseract.js-core").filter(f => /lstm\.wasm\.js$/.test(f)))
  copyFileSync(`node_modules/tesseract.js-core/${f}`, `build/ocr/${f}`);
copyFileSync("node_modules/@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz", "build/ocr/lang/por.traineddata.gz");
console.log("Leitura de fotos pronta em build/ocr/.");
