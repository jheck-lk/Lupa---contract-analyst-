import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSessao } from "../sessao.jsx";
import { Aviso, CaixaRobo, useRobo, useTitulo } from "../ui.jsx";
import { api, plural } from "../lib.js";
import { EXEMPLO, ANALISE_EXEMPLO } from "./exemplo.js";

const NIVEL = { alto: "Risco alto", medio: "Atenção", baixo: "Risco baixo" };
const LIMITE = 100000;
const tipo = p => (p.risco === "alto" ? "alto" : "atencao");

// Acha o trecho citado no contrato (exato ou pelas primeiras palavras).
function localizar(texto, trecho) {
  trecho = String(trecho || "").trim();
  if (trecho.length < 4) return null;
  const i = texto.indexOf(trecho);
  if (i >= 0) return { ini: i, fim: i + trecho.length };
  const palavras = trecho.split(/\s+/).map(p => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  for (const n of [palavras.length, 10, 6]) {
    if (n > palavras.length) continue;
    const m = new RegExp(palavras.slice(0, n).join("\\s+"), "i").exec(texto);
    if (m) return { ini: m.index, fim: m.index + m[0].length };
  }
  return null;
}

// O contrato em pedaços: texto comum e trechos grifados.
function grifar(contrato, pontos) {
  const faixas = [];
  pontos.forEach((p, i) => { const f = localizar(contrato, p.trecho); if (f) faixas.push({ ...f, i }); });
  faixas.sort((a, b) => a.ini - b.ini);
  const partes = []; let pos = 0;
  for (const f of faixas) {
    if (f.ini < pos) continue;
    partes.push({ texto: contrato.slice(pos, f.ini) });
    partes.push({ texto: contrato.slice(f.ini, f.fim), i: f.i });
    pos = f.fim;
  }
  partes.push({ texto: contrato.slice(pos) });
  return partes;
}

function Nota({ p, i, ativo, aoEscolher }) {
  return (
    <article className={"nota" + (ativo ? " ativo" : "")} id={"nota" + i} data-i={i} onClick={() => aoEscolher?.(i)}>
      <span className={"selo " + tipo(p)}>{p.risco === "alto" ? "Risco alto" : "Atenção"}</span>
      <h3>{p.titulo}</h3>
      {p.trecho && <p className="citacao">“…<mark className={tipo(p)}>{p.trecho}</mark>…”</p>}
      <p>{p.explicacao}</p>
      {p.pedir && <p className="pedir"><strong>O que pedir</strong>{p.pedir}</p>}
    </article>
  );
}
// Texto de mentira para os cartões borrados (os pontos de verdade ficam no servidor).
const FALSO = { risco: "atencao", titulo: "Ponto escondido nesta análise", explicacao: "Este ponto aparece na análise completa, com a explicação em linguagem simples.", pedir: "O que pedir para mudar." };

export default function Analisar() {
  useTitulo("Analisar contrato");
  const { config, usuario, setUsuario, local } = useSessao();
  const navegar = useNavigate();
  const robo = useRobo();
  const [contrato, setContrato] = useState(EXEMPLO);
  const [analise, setAnalise] = useState(ANALISE_EXEMPLO);
  const [editando, setEditando] = useState(false);
  const [campo, setCampo] = useState("");
  const [status, setStatus] = useState(null);
  const [pedirConta, setPedirConta] = useState(false);
  const [lendo, setLendo] = useState(false);
  const [ativo, setAtivo] = useState(null);
  const campoRef = useRef(null), vereditoRef = useRef(null);
  const exemplo = analise === ANALISE_EXEMPLO;

  // Voltou do cadastro/login com um contrato colado antes? Devolve o texto ao campo.
  useEffect(() => {
    if (!usuario) return;
    const rascunho = sessionStorage.getItem("lupa_rascunho");
    if (rascunho) { setEditando(true); setCampo(rascunho); }
  }, [usuario]);

  useEffect(() => {
    if (editando) { campoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); campoRef.current?.focus({ preventScroll: true }); }
  }, [editando]);

  function comecar() { setCampo(""); setStatus(null); setPedirConta(false); setEditando(true); }
  function mostrar(r, texto) {
    setAnalise(r); setContrato(texto); setEditando(false); setAtivo(null);
    sessionStorage.removeItem("lupa_rascunho");
    setTimeout(() => vereditoRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  }
  const escolher = (i, rolarPara) => {
    setAtivo(i);
    document.querySelector(rolarPara === "nota" ? `#nota${i}` : `.folha mark[data-i="${i}"]`)?.scrollIntoView({ behavior: "smooth", block: rolarPara === "nota" ? "nearest" : "center" });
  };

  const n = campo.trim().length, paginas = Math.max(1, Math.round(n / 4000));
  const contagem = !n ? "" : n > LIMITE ? `O contrato tem umas ${paginas} páginas e passou do limite de 25. Analise uma parte de cada vez.`
    : `Mais ou menos ${plural(paginas, "página", "páginas")}. A Lupa vai ler em ${plural(paginas, "parte", "partes")}.`;

  async function analisar() {
    const texto = campo.trim();
    if (texto.length < 80) return setStatus({ tipo: "erro", msg: "Cole o contrato inteiro, ou pelo menos algumas cláusulas." });
    if (local) return analisarLocal(texto);
    if (!usuario) { sessionStorage.setItem("lupa_rascunho", texto); setPedirConta(true); return; }
    if (!usuario.creditos && !usuario.gratisDisponivel) return setStatus({ tipo: "erro", msg: <>Você já usou sua análise grátis. <Link to="/precos/">Escolha um plano</Link> para continuar.</> });
    if (!usuario.creditos && !usuario.emailConfirmado) return setStatus({ tipo: "erro", msg: <>Confirme seu e-mail para liberar a análise grátis. O link está na sua caixa de entrada. <Link to="/conta/">Reenviar link</Link></> });
    if (robo.ativo && !robo.token()) return setStatus({ tipo: "info", msg: "Espere a confirmação de que você não é um robô, logo acima." });
    setLendo(true); setStatus({ tipo: "info", msg: "Lendo seu contrato em partes, com calma… pode levar até 1 minuto." });
    try {
      const r = await api("/api/analisar", { texto, turnstile: robo.token() });
      setUsuario(r.usuario);
      mostrar(r, texto);
      setStatus(r.cobrada ? null : { tipo: "erro", msg: "Parte da leitura falhou, então o resultado pode estar incompleto. Esta análise não foi cobrada: tente de novo daqui a pouco." });
    } catch (e) {
      setStatus({ tipo: "erro", msg: <>{e.message} {e.codigo === "sem_creditos" && <Link to="/precos/">Ver planos</Link>}{e.codigo === "confirmar_email" && <Link to="/conta/">Reenviar link</Link>}</> });
      if (e.status === 401) setUsuario(null);
    } finally { setLendo(false); robo.reset(); }
  }

  // Versão de teste dentro do Claude: a análise roda com o Claude da própria conta.
  async function analisarLocal(texto) {
    setLendo(true); setStatus({ tipo: "info", msg: "Lendo seu contrato em partes, com calma… pode levar até 1 minuto." });
    try {
      const r = await window.LupaLocal.analisar(texto, (prontas, total) => setStatus({ tipo: "info", msg: `Lendo seu contrato em partes, com calma… ${prontas} de ${total} leituras prontas.` }));
      mostrar({ ...r, ocultos: 0 }, texto);
      setStatus(r.falhas ? { tipo: "erro", msg: `${r.falhas} de ${r.leituras} leituras falharam, então o resultado pode estar incompleto.` } : null);
    } catch (e) {
      setStatus({ tipo: "erro", msg: e.code === "rate_limited" ? "Muitos pedidos agora. Tente de novo em alguns minutos." : e.code === "not_granted" ? "Sem permissão para usar o Claude aqui." : "Não deu para analisar agora. Tente de novo." });
    } finally { setLendo(false); }
  }

  async function dev(caminho) {
    try { setUsuario(await api(caminho, {})); setPedirConta(false); } catch (e) { setStatus({ tipo: "erro", msg: e.message }); }
  }
  async function sair() { await api("/api/sair", {}).catch(() => {}); setUsuario(null); }

  const ocultos = analise.ocultos || 0;
  const altos = analise.pontos.filter(p => p.risco === "alto").length, atencao = analise.pontos.length - altos;
  const total = analise.pontos.length + ocultos;
  const saldo = usuario && (usuario.creditos ? plural(usuario.creditos, "análise completa", "análises completas") : usuario.gratisDisponivel ? "1 análise grátis" : "sem análises");

  return (
    <main className="pagina-app">
      <section className="wrap cabeca-app">
        <div>
          <h1>Analisar contrato</h1>
          <p>{exemplo ? "Cole o texto e veja o que pode te prejudicar antes de assinar. Abaixo, um exemplo com um contrato inventado: toque num trecho grifado para ver a explicação."
            : "Este é o resultado do seu contrato. Toque num trecho grifado para ver a explicação."}</p>
        </div>
        {!editando && <button id="btTopo" className="btn destaque grande" onClick={comecar}>{exemplo ? "Colar meu contrato" : "Analisar outro contrato"}</button>}
      </section>

      {(local || config.modoDev) && (
        <div className="wrap"><div className="teste" id="conta" aria-live="polite">
          {local ? <span>Modo de teste: a análise usa o seu Claude, sem login e sem créditos.</span>
            : !usuario ? <><span>Modo de teste</span><button className="btn" id="btDevEntrar" onClick={() => dev("/api/dev/entrar")}>Entrar sem senha</button></>
            : <><span>Modo de teste: {usuario.email}, {saldo}</span><button className="btn" id="btDevCredito" onClick={() => dev("/api/dev/creditos")}>+1 crédito</button><button className="btn" id="btSair" onClick={sair}>Sair</button></>}
        </div></div>
      )}

      {!editando && (
        <section className="wrap" aria-live="polite" id="resultado">
          <div className={"veredito " + (analise.nivel || "medio")} id="veredito" ref={vereditoRef}>
            <p className="nivel">{NIVEL[analise.nivel] || NIVEL.medio}: {plural(total, "ponto para olhar", "pontos para olhar")}</p>
            <div className="placar">
              {altos > 0 && <span className="selo alto">{plural(altos, "risco alto", "riscos altos")}</span>}
              {atencao > 0 && <span className="selo atencao">{atencao} de atenção</span>}
              {ocultos > 0 && <span className="selo neutro">{ocultos} na análise completa</span>}
            </div>
            <p className="resumo">{analise.resumo}</p>
          </div>
          <p className="aviso-ia">{exemplo && "Exemplo com um contrato inventado. "}Leitura feita por IA, para apoiar você: não é consultoria jurídica e pode deixar passar pontos importantes.</p>
        </section>
      )}

      <div className="wrap mesa">
        <div className="folha">
          {!editando ? (
            <>
              <h2 className="titulo-folha">O contrato, grifado</h2>
              <div className="texto" id="texto">
                {grifar(contrato, analise.pontos).map((t, k) => t.i === undefined ? t.texto : (
                  <mark key={k} className={tipo(analise.pontos[t.i]) + (ativo === t.i ? " ativo" : "")} data-i={t.i} tabIndex={0}
                    onClick={() => escolher(t.i, "nota")} onKeyDown={e => e.key === "Enter" && escolher(t.i, "nota")}>{t.texto}</mark>
                ))}
              </div>
            </>
          ) : (
            <>
              <label className="titulo-folha" htmlFor="campo">Cole o texto do contrato</label>
              <textarea id="campo" ref={campoRef} value={campo} onChange={e => setCampo(e.target.value)} placeholder="Cole aqui o texto do contrato" />
              <p className={"contagem" + (n > LIMITE ? " passou" : "")} aria-live="polite">{contagem}</p>
              <p className="dica">Se quiser, apague nomes, CPFs e endereços antes de colar. A análise funciona do mesmo jeito, e o texto não fica guardado.</p>
              <CaixaRobo robo={robo} />
              <div className="acoes">
                <button id="btAnalisar" className="btn destaque grande" onClick={analisar} disabled={lendo}>{lendo ? "Lendo…" : "Analisar contrato"}</button>
                <button id="btExemplo" className="btn contorno grande" onClick={() => setCampo(EXEMPLO)}>Usar o exemplo</button>
                <button id="btCancelar" className="btn texto" onClick={() => { setEditando(false); setStatus(null); }}>Cancelar</button>
              </div>
              {pedirConta && (
                <div className="precisa" id="entrarAqui">
                  <div className="aviso info">Crie uma conta grátis para analisar. A primeira análise sai por nossa conta.</div>
                  <div className="linha-botoes">
                    <Link className="btn primario" to="/criar-conta/?voltar=%2Fapp%2F">Criar conta grátis</Link>
                    <Link className="btn contorno" to="/entrar/?voltar=%2Fapp%2F">Já tenho conta</Link>
                  </div>
                </div>
              )}
            </>
          )}
          <Aviso id="status" aviso={status} role="status" />
        </div>

        {!editando && (
          <aside className="notas" id="notas" aria-label="Pontos encontrados">
            {!analise.pontos.length && !ocultos ? <><h2>Nada grave encontrado</h2><p className="vazio">Mesmo assim, leia com calma antes de assinar.</p></> : (
              <>
                <h2>{ocultos ? "Os pontos mais graves" : "O que foi grifado"}</h2>
                {analise.pontos.map((p, i) => <Nota key={i} p={p} i={i} ativo={ativo === i} aoEscolher={i => escolher(i, "mark")} />)}
                {ocultos > 0 && (
                  <div className="escondidos">
                    <div aria-hidden="true">{Array.from({ length: Math.min(ocultos, 3) }, (_, k) => <Nota key={k} p={FALSO} i={"x" + k} />)}</div>
                    <div className="desbloquear">
                      <p>Mais {plural(ocultos, "ponto encontrado", "pontos encontrados")}</p>
                      <span>Veja todos com uma análise completa.</span>
                      <button className="btn destaque" id="btDesbloquear" onClick={() => navegar("/precos/")}>Ver planos</button>
                    </div>
                  </div>
                )}
              </>
            )}
          </aside>
        )}
      </div>
    </main>
  );
}
