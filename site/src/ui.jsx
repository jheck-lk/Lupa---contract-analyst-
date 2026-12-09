import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Logo } from "./icones.jsx";
import { useSessao } from "./sessao.jsx";
import { api, carregarScript } from "./lib.js";

export function Marca() {
  return <><Logo /><span>Lupa<small>de contratos</small></span></>;
}

export function Topo() {
  const { usuario, local } = useSessao();
  if (local) return <header className="topo"><div className="wrap"><span className="logo"><Marca /></span></div></header>;
  return (
    <header className="topo" id="topo">
      <div className="wrap">
        <Link className="logo" to="/"><Marca /></Link>
        <nav className="menu" aria-label="Principal">
          <Link to="/#como">Como funciona</Link>
          <NavLink to="/precos/">Preços</NavLink>
          <Link to="/#duvidas">Dúvidas</Link>
          <NavLink to="/sobre/">Quem somos</NavLink>
        </nav>
        <div className="acoes">
          {usuario
            ? <><Link className="btn texto" to="/conta/">Minha conta</Link><Link className="btn primario" to="/app/">Analisar<span className="so-pc">&nbsp;contrato</span></Link></>
            : <><Link className="btn texto" to="/entrar/">Entrar</Link><Link className="btn primario" to="/criar-conta/">Criar conta<span className="so-pc">&nbsp;grátis</span></Link></>}
        </div>
      </div>
    </header>
  );
}

export function Rodape() {
  const { local, config } = useSessao();
  if (local) return null;
  return (
    <footer className="rodape">
      <div className="wrap">
        <div className="colunas">
          <div>
            <Link className="logo" to="/"><Marca /></Link>
            <p className="sobre-rodape">Leitura de contratos para quem não tem advogado na empresa. A Lupa ajuda a entender, mas não substitui um advogado.</p>
          </div>
          <div><h4>Produto</h4><ul><li><Link to="/app/">Analisar contrato</Link></li><li><Link to="/precos/">Preços</Link></li><li><Link to="/#como">Como funciona</Link></li><li><Link to="/guias/">Guias de contrato</Link></li></ul></div>
          <div><h4>Conta</h4><ul><li><Link to="/entrar/">Entrar</Link></li><li><Link to="/criar-conta/">Criar conta</Link></li><li><Link to="/conta/">Minha conta</Link></li></ul></div>
          <div><h4>Ajuda</h4><ul><li><Link to="/sobre/">Quem somos</Link></li><li><Link to="/#duvidas">Dúvidas frequentes</Link></li><li><Link to="/contato/">Contato</Link></li><li><Link to="/termos/">Termos de Uso</Link></li><li><Link to="/privacidade/">Privacidade</Link></li></ul></div>
        </div>
        <div className="base"><span>Lupa de contratos, feita em Guarulhos (SP)</span><span>Pagamentos processados pelo {config.pagadora || "Stripe"}</span></div>
      </div>
    </footer>
  );
}

// Título da aba.
export function useTitulo(titulo) {
  useEffect(() => { document.title = titulo ? `${titulo} | Lupa de contratos` : "Lupa de contratos: leia o contrato antes de assinar"; }, [titulo]);
}

// Mensagem de erro, informação ou sucesso. aviso = { tipo: "erro" | "info" | "ok", msg } ou null.
export function Aviso({ id, aviso, role = "alert" }) {
  return <div id={id} role={role} hidden={!aviso} className={aviso ? `aviso ${aviso.tipo}` : undefined}>{aviso?.msg}</div>;
}

export function CampoSenha({ id, rotulo, ajuda, extra, ...resto }) {
  const [ver, setVer] = useState(false);
  return (
    <div className="campo">
      {extra ? <div className="linha-label"><label htmlFor={id}>{rotulo}</label>{extra}</div> : <label htmlFor={id}>{rotulo}</label>}
      <div className="com-botao">
        <input id={id} type={ver ? "text" : "password"} {...resto} />
        <button type="button" onClick={() => setVer(!ver)} aria-pressed={ver}>{ver ? "Esconder" : "Mostrar"}</button>
      </div>
      {ajuda && <span className="ajuda">{ajuda}</span>}
    </div>
  );
}

// Botão que fica "ocupado" enquanto espera o servidor.
export function useOcupado() {
  const [ocupado, setOcupado] = useState(false);
  const rodar = async fn => { setOcupado(true); try { return await fn(); } finally { setOcupado(false); } };
  return [ocupado, rodar];
}

// Anti-robô (Cloudflare Turnstile). Sem chave configurada, não mostra nada e não pede token.
export function useRobo() {
  const { config } = useSessao();
  const lugar = useRef(null), token = useRef(""), id = useRef(null);
  const [erro, setErro] = useState("");
  const chave = config.turnstileSiteKey;
  useEffect(() => {
    if (!chave || !lugar.current || id.current !== null) return;
    let vivo = true;
    carregarScript("https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit").then(() => {
      if (!vivo || !lugar.current) return;
      id.current = window.turnstile.render(lugar.current, {
        sitekey: chave, language: "pt-br", theme: "dark", size: "flexible", retry: "auto", "refresh-expired": "auto",
        callback: t => { token.current = t; setErro(""); },
        "expired-callback": () => { token.current = ""; },
        // O código ajuda a descobrir o motivo (ex.: 110200 = endereço do site não cadastrado no Turnstile).
        "error-callback": codigo => { token.current = ""; setErro(`A verificação contra robôs falhou (código ${codigo}). Recarregue a página.`); return true; }
      });
    }).catch(() => setErro("Não deu para carregar a proteção contra robôs. Recarregue a página."));
    return () => { vivo = false; if (id.current !== null) { window.turnstile?.remove(id.current); id.current = null; } };
  }, [chave]);
  return {
    ativo: Boolean(chave),
    token: () => token.current,
    reset: () => { token.current = ""; if (id.current !== null) window.turnstile?.reset(id.current); },
    lugar, erro
  };
}
export function CaixaRobo({ robo, hidden }) {
  // A caixa precisa ficar visível enquanto verifica: escondida, o Turnstile não termina nunca.
  return <div hidden={hidden || !robo.ativo}><div className="robo" ref={robo.lugar} />{robo.erro && <p className="robo-erro" role="alert">{robo.erro}</p>}</div>;
}

// Botão "Continuar com o Google". Some sozinho se o Google não estiver configurado.
export function BotaoGoogle({ aoEntrar, aoErrar, aoMostrar }) {
  const { config, configPronta } = useSessao();
  const lugar = useRef(null);
  const chamadas = useRef({ aoEntrar, aoErrar }); chamadas.current = { aoEntrar, aoErrar };
  const [visivel, setVisivel] = useState(false);
  useEffect(() => {
    if (!configPronta) return;
    if (!config.googleClientId) { aoMostrar?.(false); return; }
    carregarScript("https://accounts.google.com/gsi/client").then(() => {
      window.google.accounts.id.initialize({
        client_id: config.googleClientId,
        // No Chrome, entra pelo próprio navegador (FedCM) em vez de abrir uma janela do Google,
        // que em alguns celulares fica em branco. Onde não houver, volta à janela.
        use_fedcm_for_button: true,
        callback: async r => {
          try { chamadas.current.aoEntrar(await api("/api/entrar/google", { credential: r.credential })); }
          catch (e) { chamadas.current.aoErrar?.(e); }
        }
      });
      setVisivel(true); aoMostrar?.(true);
      window.google.accounts.id.renderButton(lugar.current, { text: "continue_with", locale: "pt-BR", shape: "pill", theme: "filled_black", size: "large", width: Math.min(lugar.current.clientWidth || 360, 400) });
    }).catch(() => aoMostrar?.(false));
  }, [configPronta, config.googleClientId]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="google" ref={lugar} hidden={!visivel} />;
}

export function Perguntas({ itens }) {
  return (
    <div className="perguntas">
      {itens.map(([p, r]) => <details key={p}><summary>{p}</summary><p>{r}</p></details>)}
    </div>
  );
}
