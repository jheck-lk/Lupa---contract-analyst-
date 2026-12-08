// Versão de teste da Lupa para rodar dentro do Claude (artefato): só a página de análise.
// A análise usa o Claude da própria conta de quem abre: sem servidor, sem login,
// sem créditos e sem custo de API. Gerada por "npm run artefato".
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "./estilo.css";
import { Sessao } from "./sessao.jsx";
import { Topo } from "./ui.jsx";
import { Dicas, Toasts } from "./efeitos.jsx";
import Analisar from "./paginas/Analisar.jsx";
import { analisar, lerJSON, MAX_CARACTERES } from "../../src/analise.js";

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

createRoot(document.getElementById("raiz")).render(
  <StrictMode>
    <MemoryRouter initialEntries={["/app/"]}>
      <Sessao local><Toasts><Topo /><Analisar /><Dicas /></Toasts></Sessao>
    </MemoryRouter>
  </StrictMode>
);
