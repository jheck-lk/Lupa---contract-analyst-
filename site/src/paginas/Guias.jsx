import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { GUIAS, htmlDoGuia, htmlDaLista, TITULO_LISTA, DESCRICAO_LISTA } from "../guias.js";
import { useTitulo } from "../ui.jsx";
import { NaoEncontrada } from "./Textos.jsx";

// Descrição da página para o Google (a versão pronta de scripts/prerender.mjs já vem com ela).
function useDescricao(texto) {
  useEffect(() => {
    const m = document.querySelector('meta[name="description"]');
    if (!m) return;
    const antes = m.content;
    m.content = texto;
    return () => { m.content = antes; };
  }, [texto]);
}

// O HTML dos guias usa <a href="/..."> comuns; aqui eles viram navegação sem recarregar.
function Texto({ html }) {
  const navegar = useNavigate();
  function clique(e) {
    const a = e.target.closest("a[href^='/']");
    if (e.defaultPrevented || !a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    navegar(a.getAttribute("href"));
  }
  return <main className="wrap texto-longo" onClick={clique} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function ListaGuias() {
  useTitulo(TITULO_LISTA);
  useDescricao(DESCRICAO_LISTA);
  return <Texto html={htmlDaLista()} />;
}

export function Guia() {
  const { slug } = useParams();
  const g = GUIAS.find(x => x.slug === slug);
  useTitulo(g?.titulo);
  useDescricao(g?.descricao || DESCRICAO_LISTA);
  if (!g) return <NaoEncontrada />;
  return <Texto html={htmlDoGuia(g)} />;
}
