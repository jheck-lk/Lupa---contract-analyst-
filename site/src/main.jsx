import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import "./estilo.css";
import { Sessao } from "./sessao.jsx";
import { Rodape, Topo } from "./ui.jsx";
import Inicio from "./paginas/Inicio.jsx";
import Precos from "./paginas/Precos.jsx";
import Analisar from "./paginas/Analisar.jsx";
import { Entrar, CriarConta, RecuperarSenha, NovaSenha, ConfirmarEmail } from "./paginas/Acesso.jsx";
import Conta from "./paginas/Conta.jsx";
import { ListaGuias, Guia } from "./paginas/Guias.jsx";
import { Sobre, Contato, Termos, Privacidade, NaoEncontrada } from "./paginas/Textos.jsx";

// Ao trocar de página, volta ao topo; com #algo no endereço, rola até ele.
function Rolagem() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) { window.scrollTo(0, 0); return; }
    const ir = () => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
    const t = setTimeout(ir, 60);
    return () => clearTimeout(t);
  }, [pathname, hash]);
  return null;
}

function Moldura() {
  return <><Rolagem /><Topo /><Outlet /><Rodape /></>;
}

createRoot(document.getElementById("raiz")).render(
  <StrictMode>
    <BrowserRouter>
      <Sessao>
        <Routes>
          <Route element={<Moldura />}>
            <Route index element={<Inicio />} />
            <Route path="precos" element={<Precos />} />
            <Route path="app" element={<Analisar />} />
            <Route path="entrar" element={<Entrar />} />
            <Route path="criar-conta" element={<CriarConta />} />
            <Route path="recuperar-senha" element={<RecuperarSenha />} />
            <Route path="nova-senha" element={<NovaSenha />} />
            <Route path="confirmar-email" element={<ConfirmarEmail />} />
            <Route path="conta" element={<Conta />} />
            <Route path="guias" element={<ListaGuias />} />
            <Route path="guias/:slug" element={<Guia />} />
            <Route path="sobre" element={<Sobre />} />
            <Route path="contato" element={<Contato />} />
            <Route path="termos" element={<Termos />} />
            <Route path="privacidade" element={<Privacidade />} />
            <Route path="termos.html" element={<Navigate to="/termos/" replace />} />
            <Route path="privacidade.html" element={<Navigate to="/privacidade/" replace />} />
            <Route path="*" element={<NaoEncontrada />} />
          </Route>
        </Routes>
      </Sessao>
    </BrowserRouter>
  </StrictMode>
);
