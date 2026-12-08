import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "./lib.js";

// Quem está usando o site e a configuração pública do servidor, para todas as páginas.
// usuario: undefined enquanto carrega, null sem login, objeto com login.
const Contexto = createContext(null);

export function Sessao({ children, local = false }) {
  const [config, setConfig] = useState(local ? {} : null);
  const [usuario, setUsuario] = useState(local ? null : undefined);

  const recarregar = useCallback(async () => {
    const u = await api("/api/eu").catch(() => null);
    setUsuario(u);
    return u;
  }, []);

  useEffect(() => {
    if (local) return;
    api("/api/config").catch(() => ({})).then(setConfig);
    recarregar();
  }, [local, recarregar]);

  return <Contexto.Provider value={{ config: config || {}, configPronta: config !== null, usuario, setUsuario, recarregar, local }}>{children}</Contexto.Provider>;
}

export const useSessao = () => useContext(Contexto);
