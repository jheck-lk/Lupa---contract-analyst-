import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSessao } from "../sessao.jsx";
import { Aviso, BotaoGoogle, CaixaRobo, CampoSenha, useOcupado, useRobo, useTitulo } from "../ui.jsx";
import { api, voltarPara } from "../lib.js";

function Caixa({ titulo, sub, children, ...resto }) {
  return (
    <main className="pagina-form">
      <div className="caixa" {...resto}>
        <div><h1>{titulo}</h1>{sub && <p className="sub">{sub}</p>}</div>
        {children}
      </div>
    </main>
  );
}

// Quem já entrou e abre "Entrar" ou "Criar conta" vai direto para onde queria.
function useJaEntrou() {
  const { usuario } = useSessao();
  const navegar = useNavigate();
  useEffect(() => { if (usuario) navegar(voltarPara(), { replace: true }); }, [usuario, navegar]);
}

// Lê o código do link do e-mail (depois do #) e tira ele da barra de endereço.
function useCodigoDoLink() {
  const [codigo] = useState(() => location.hash.slice(1));
  useEffect(() => { history.replaceState(history.state, "", location.pathname); }, []);
  return codigo;
}

export function Entrar() {
  useTitulo("Entrar"); useJaEntrou();
  const { config, setUsuario } = useSessao();
  const robo = useRobo();
  const [email, setEmail] = useState(""), [senha, setSenha] = useState("");
  const [aviso, setAviso] = useState(null), [comGoogle, setComGoogle] = useState(false);
  const [ocupado, rodar] = useOcupado();
  const entrou = u => { setUsuario(u); location.href = voltarPara(); };

  async function enviar(e) {
    e.preventDefault();
    if (!email.trim() || !senha) return setAviso({ tipo: "erro", msg: "Preencha o e-mail e a senha." });
    if (robo.ativo && !robo.token()) return setAviso({ tipo: "erro", msg: "Espere a confirmação de que você não é um robô." });
    setAviso(null);
    try { entrou(await rodar(() => api("/api/entrar/senha", { email: email.trim(), senha, turnstile: robo.token() }))); }
    catch (err) { setAviso({ tipo: "erro", msg: err.message }); robo.reset(); }
  }

  return (
    <Caixa titulo="Entrar" sub="Use sua conta Google ou o e-mail e a senha que você cadastrou.">
      <form className="form" id="form" onSubmit={enviar} noValidate>
        <BotaoGoogle aoEntrar={entrou} aoErrar={e => setAviso({ tipo: "erro", msg: e.message })} aoMostrar={setComGoogle} />
        {comGoogle && <div className="ou">ou com e-mail</div>}
        <div className="campo"><label htmlFor="email">E-mail</label><input id="email" type="email" autoComplete="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
        <CampoSenha id="senha" rotulo="Senha" autoComplete="current-password" value={senha} onChange={e => setSenha(e.target.value)} extra={<Link to="/recuperar-senha/">Esqueci minha senha</Link>} />
        <CaixaRobo robo={robo} />
        <Aviso id="aviso" aviso={aviso} />
        <button className="btn destaque grande cheio" id="bt" disabled={ocupado}>{ocupado ? "Entrando…" : "Entrar"}</button>
        {config.modoDev && <button type="button" className="btn contorno cheio" id="btDev" onClick={async () => entrou(await api("/api/dev/entrar", { email: email || undefined }))}>Entrar sem senha (só no teste)</button>}
        <p className="rodape-caixa">Ainda não tem conta? <Link to="/criar-conta/">Criar conta grátis</Link></p>
      </form>
    </Caixa>
  );
}

export function CriarConta() {
  useTitulo("Criar conta"); useJaEntrou();
  const { setUsuario } = useSessao();
  const robo = useRobo();
  const [dados, setDados] = useState({ nome: "", email: "", senha: "", aceite: false });
  const [aviso, setAviso] = useState(null), [comGoogle, setComGoogle] = useState(false);
  const [pronto, setPronto] = useState(null);
  const [ocupado, rodar] = useOcupado();
  const mudar = k => e => setDados({ ...dados, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function enviar(e) {
    e.preventDefault();
    const d = { ...dados, nome: dados.nome.trim(), email: dados.email.trim() };
    if (!d.email || !d.senha) return setAviso({ tipo: "erro", msg: "Preencha o e-mail e a senha." });
    if (d.senha.length < 8) return setAviso({ tipo: "erro", msg: "A senha precisa ter pelo menos 8 caracteres." });
    if (!d.aceite) return setAviso({ tipo: "erro", msg: "Para criar a conta, aceite os Termos de Uso e a Política de Privacidade." });
    if (robo.ativo && !robo.token()) return setAviso({ tipo: "erro", msg: "Espere a confirmação de que você não é um robô." });
    setAviso(null);
    try {
      const u = await rodar(() => api("/api/cadastrar", { ...d, turnstile: robo.token() }));
      setPronto(u);
    } catch (err) { setAviso({ tipo: "erro", msg: err.message }); robo.reset(); }
  }

  if (pronto) return (
    <Caixa titulo="Confirme seu e-mail" id="pronto">
      <p>Enviamos um link para <strong>{pronto.email}</strong>. Abra o e-mail e toque em Confirmar para liberar sua análise grátis. Se não aparecer em alguns minutos, olhe a pasta de spam.</p>
      <Aviso id="avisoPronto" aviso={pronto.linkDev ? { tipo: "info", msg: <>Modo de teste: o e-mail não é enviado. <a href={pronto.linkDev}>Abrir o link de confirmação</a></> } : null} />
      <a className="btn destaque grande cheio" href="/app/" onClick={() => setUsuario(pronto)}>Ir para a análise</a>
      <p className="rodape-caixa">E-mail errado? Exclua a conta em <a href="/conta/">Minha conta</a> e crie de novo.</p>
    </Caixa>
  );

  return (
    <Caixa titulo="Criar conta" sub="A primeira análise é grátis. Não pedimos cartão.">
      <form className="form" id="form" onSubmit={enviar} noValidate>
        <BotaoGoogle aoEntrar={u => { setUsuario(u); location.href = voltarPara(); }} aoErrar={e => setAviso({ tipo: "erro", msg: e.message })} aoMostrar={setComGoogle} />
        {comGoogle && <><p className="letra-miuda">Ao continuar com o Google, você aceita os <Link to="/termos/">Termos de Uso</Link> e a <Link to="/privacidade/">Política de Privacidade</Link>.</p><div className="ou">ou com e-mail</div></>}
        <div className="campo"><label htmlFor="nome">Seu nome</label><input id="nome" type="text" autoComplete="name" maxLength={120} value={dados.nome} onChange={mudar("nome")} /></div>
        <div className="campo"><label htmlFor="email">E-mail</label><input id="email" type="email" autoComplete="email" inputMode="email" value={dados.email} onChange={mudar("email")} /></div>
        <CampoSenha id="senha" rotulo="Senha" autoComplete="new-password" value={dados.senha} onChange={mudar("senha")} ajuda="Pelo menos 8 caracteres." />
        <label className="marcar"><input type="checkbox" id="aceite" checked={dados.aceite} onChange={mudar("aceite")} /> <span>Li e aceito os <a href="/termos/" target="_blank">Termos de Uso</a> e a <a href="/privacidade/" target="_blank">Política de Privacidade</a>.</span></label>
        <CaixaRobo robo={robo} />
        <Aviso id="aviso" aviso={aviso} />
        <button className="btn destaque grande cheio" id="bt" disabled={ocupado}>{ocupado ? "Criando conta…" : "Criar conta"}</button>
        <p className="rodape-caixa">Já tem conta? <Link to="/entrar/">Entrar</Link></p>
      </form>
    </Caixa>
  );
}

export function RecuperarSenha() {
  useTitulo("Esqueci minha senha");
  const robo = useRobo();
  const [email, setEmail] = useState(""), [aviso, setAviso] = useState(null);
  const [ocupado, rodar] = useOcupado();
  async function enviar(e) {
    e.preventDefault();
    if (!email.trim()) return setAviso({ tipo: "erro", msg: "Digite seu e-mail." });
    if (robo.ativo && !robo.token()) return setAviso({ tipo: "erro", msg: "Espere a confirmação de que você não é um robô." });
    try {
      const d = await rodar(() => api("/api/esqueci-senha", { email: email.trim(), turnstile: robo.token() }));
      setAviso({ tipo: "ok", msg: <>Se existir uma conta com esse e-mail, o link já está a caminho. Ele vale por 1 hora. Olhe também a pasta de spam.{d.linkDev && <><br /><br />Modo de teste: <a href={d.linkDev}>abrir o link</a></>}</> });
    } catch (err) { setAviso({ tipo: "erro", msg: err.message }); }
    robo.reset();
  }
  return (
    <Caixa titulo="Esqueci minha senha" sub="Digite o e-mail da sua conta. Vamos mandar um link para você criar uma senha nova.">
      <form className="form" id="form" onSubmit={enviar} noValidate>
        <div className="campo"><label htmlFor="email">E-mail</label><input id="email" type="email" autoComplete="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
        <CaixaRobo robo={robo} />
        <Aviso id="aviso" aviso={aviso} />
        <button className="btn destaque grande cheio" id="bt" disabled={ocupado}>{ocupado ? "Enviando…" : "Enviar link"}</button>
        <p className="rodape-caixa">Lembrou? <Link to="/entrar/">Entrar</Link></p>
      </form>
    </Caixa>
  );
}

export function NovaSenha() {
  useTitulo("Nova senha");
  const codigo = useCodigoDoLink();
  const [senha, setSenha] = useState(""), [repetir, setRepetir] = useState("");
  const [aviso, setAviso] = useState(codigo ? null : { tipo: "erro", msg: <>Link incompleto. Peça um novo em <Link to="/recuperar-senha/">Esqueci minha senha</Link>.</> });
  const [feito, setFeito] = useState(false);
  const [ocupado, rodar] = useOcupado();
  async function enviar(e) {
    e.preventDefault();
    if (senha !== repetir) return setAviso({ tipo: "erro", msg: "As duas senhas não são iguais." });
    try { await rodar(() => api("/api/nova-senha", { codigo, senha })); setFeito(true); }
    catch (err) { setAviso({ tipo: "erro", msg: err.message }); }
  }
  if (feito) return <Caixa titulo="Senha trocada" sub="Agora é só entrar com a senha nova."><Link className="btn destaque grande cheio" to="/entrar/">Entrar</Link></Caixa>;
  return (
    <Caixa titulo="Crie uma nova senha" sub="Depois de trocar, as sessões abertas em outros aparelhos são encerradas.">
      <form className="form" id="form" onSubmit={enviar} noValidate>
        <CampoSenha id="senha" rotulo="Nova senha" autoComplete="new-password" value={senha} onChange={e => setSenha(e.target.value)} ajuda="Pelo menos 8 caracteres." />
        <div className="campo"><label htmlFor="repetir">Repita a nova senha</label><input id="repetir" type="password" autoComplete="new-password" value={repetir} onChange={e => setRepetir(e.target.value)} /></div>
        <Aviso id="aviso" aviso={aviso} />
        <button className="btn destaque grande cheio" id="bt" disabled={ocupado || !codigo}>{ocupado ? "Salvando…" : "Salvar nova senha"}</button>
      </form>
    </Caixa>
  );
}

export function ConfirmarEmail() {
  useTitulo("Confirmar e-mail");
  const codigo = useCodigoDoLink();
  const { recarregar } = useSessao();
  const [res, setRes] = useState(null);
  const pedido = useRef(null);
  useEffect(() => {
    // Um pedido só, mesmo se o React montar a página duas vezes no modo de desenvolvimento.
    pedido.current ??= codigo ? api("/api/confirmar-email", { codigo }) : Promise.reject(new Error("Link incompleto. Abra de novo o link do e-mail."));
    pedido.current.then(() => { setRes({ ok: true }); recarregar(); }, e => setRes({ ok: false, msg: e.message }));
  }, [codigo, recarregar]);
  if (!res) return <Caixa titulo="Confirmando seu e-mail…" aria-live="polite" />;
  return res.ok
    ? <Caixa titulo="E-mail confirmado" sub="Sua análise grátis está liberada."><Link className="btn destaque grande cheio" to="/app/">Analisar meu contrato</Link></Caixa>
    : <Caixa titulo="Não deu para confirmar" sub={res.msg}><Link className="btn contorno cheio" to="/conta/">Ir para minha conta</Link></Caixa>;
}
