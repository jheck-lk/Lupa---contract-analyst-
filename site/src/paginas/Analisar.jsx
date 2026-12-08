import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSessao } from "../sessao.jsx";
import { Aviso, useTitulo } from "../ui.jsx";
import { api, plural } from "../lib.js";
import { EXEMPLO, ANALISE_EXEMPLO } from "./exemplo.js";
import { textoDoPdf, textoDasFotos } from "../extrair.js";
import { Logo } from "../icones.jsx";
import { Embaralhar, Modal, transicao, useToast } from "../efeitos.jsx";

// Frases do carregamento (embaralham e se formam uma depois da outra).
const ETAPAS = ["Separando as cláusulas", "Procurando multas e prazos de aviso", "Conferindo reajuste, foro e renovação", "Vendo o que pode te prejudicar", "Escrevendo o que pedir para mudar"];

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

// Depois de uma análise de verdade: "ajudou?" e o botão de mandar a Lupa para alguém.
const LINK_SITE = "https://lupa.lupacontratos.workers.dev";
const TEXTO_INDICAR = "Achei um site que lê contrato e mostra as cláusulas que podem te prejudicar, com o que pedir para mudar. A primeira análise é grátis:";

function Indicar({ className = "btn contorno" }) {
  const toast = useToast();
  async function indicar() {
    if (navigator.share) { try { await navigator.share({ title: "Lupa de contratos", text: TEXTO_INDICAR, url: LINK_SITE }); } catch { /* fechou sem mandar */ } return; }
    window.open("https://wa.me/?text=" + encodeURIComponent(TEXTO_INDICAR + " " + LINK_SITE), "_blank", "noopener");
    toast({ tipo: "info", msg: "Abrimos o WhatsApp com a mensagem pronta." });
  }
  return <button className={className} onClick={indicar}>Mandar para alguém</button>;
}

function Opiniao() {
  const toast = useToast();
  const [ajudou, setAjudou] = useState(null);
  const [comentario, setComentario] = useState("");
  const [enviada, setEnviada] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  async function enviar(valor = ajudou, texto = comentario) {
    setOcupado(true);
    try { await api("/api/opiniao", { ajudou: valor, comentario: texto }); setEnviada(true); toast({ msg: "Valeu! Sua opinião vai direto para quem faz a Lupa." }); }
    catch (e) { toast({ tipo: "erro", msg: e.message }); }
    finally { setOcupado(false); }
  }
  if (enviada) return (
    <div className="opiniao" id="opiniao">
      <div><h2>Obrigado pela opinião</h2><p>Conhece alguém que vai assinar um contrato? A primeira análise é grátis para essa pessoa também.</p></div>
      <div className="linha-botoes"><Indicar className="btn destaque" /></div>
    </div>
  );
  return (
    <div className="opiniao" id="opiniao">
      <div><h2>Essa análise te ajudou?</h2><p>Sua resposta ajuda a deixar a Lupa melhor. Leva 10 segundos.</p></div>
      <div className="linha-botoes">
        <button className={"btn contorno" + (ajudou === true ? " escolhido" : "")} aria-pressed={ajudou === true} id="btAjudou" onClick={() => setAjudou(true)}>Sim, ajudou</button>
        <button className={"btn contorno" + (ajudou === false ? " escolhido" : "")} aria-pressed={ajudou === false} id="btNaoAjudou" onClick={() => setAjudou(false)}>Não muito</button>
      </div>
      {ajudou !== null && (
        <form className="opiniao-form" onSubmit={e => { e.preventDefault(); enviar(); }}>
          <label htmlFor="comentario">{ajudou ? "O que foi mais útil? (opcional)" : "O que faltou ou ficou confuso? (opcional)"}</label>
          <textarea id="comentario" rows={3} maxLength={600} value={comentario} onChange={e => setComentario(e.target.value)} placeholder="Não cole o contrato aqui, só a sua opinião." />
          <div><button className="btn destaque" id="btOpiniao" disabled={ocupado}>{ocupado ? "Enviando…" : "Enviar opinião"}</button></div>
        </form>
      )}
    </div>
  );
}

// Enquanto a IA lê: uma prévia do resultado (como o YouTube faz ao carregar), com o contrato
// passando de leve ao fundo e a lupa flutuando por cima.
function Carregando({ texto }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, []);
  const osso = c => <i className={"osso " + (c || "")} />;
  return (
    <div className="carregando" ref={ref} aria-busy="true">
      <p className="so-leitor" role="status">Lendo seu contrato. Pode levar até 1 minuto.</p>
      <section className="wrap" aria-hidden="true">
        <div className="veredito esq"><p className="nivel"><Embaralhar frases={ETAPAS} />…</p><div className="placar">{osso("selo-osso")}{osso("selo-osso")}</div>{osso()}{osso("curto")}</div>
      </section>
      <div className="wrap mesa" aria-hidden="true">
        <div className="folha folha-lendo">
          <div className="rolo"><div>{texto}</div><div>{texto}</div></div>
          <div className="lupa-voando"><Logo tamanho={72} /></div>
        </div>
        <aside className="notas esq-notas">
          {[0, 1, 2].map(k => <div key={k} className="nota esq">{osso("selo-osso")}{osso("medio")}{osso()}{osso("curto")}</div>)}
        </aside>
      </div>
    </div>
  );
}

export default function Analisar() {
  useTitulo("Analisar contrato");
  const { config, usuario, setUsuario, local } = useSessao();
  const navegar = useNavigate();
  const [contrato, setContrato] = useState(EXEMPLO);
  const [analise, setAnalise] = useState(ANALISE_EXEMPLO);
  const [editando, setEditando] = useState(false);
  const [campo, setCampo] = useState("");
  const [status, setStatus] = useState(null);
  const [pedirConta, setPedirConta] = useState(false);
  const [lendo, setLendo] = useState(false);
  const [ativo, setAtivo] = useState(null);
  const [extraindo, setExtraindo] = useState(null); // { msg, porcento } enquanto lê foto ou PDF
  const campoRef = useRef(null), vereditoRef = useRef(null), fotoRef = useRef(null), pdfRef = useRef(null);
  const exemplo = analise === ANALISE_EXEMPLO;
  const toast = useToast();

  // Voltou do cadastro/login com um contrato colado antes? Devolve o texto ao campo.
  useEffect(() => {
    if (!usuario) return;
    const rascunho = sessionStorage.getItem("lupa_rascunho");
    if (rascunho) { setEditando(true); setCampo(rascunho); }
  }, [usuario]);

  useEffect(() => {
    if (!editando) return;
    // Rola até o começo da área (com os botões de foto e PDF). No celular não foca o campo,
    // senão o teclado abre e esconde as outras opções.
    document.querySelector(".mesa")?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (matchMedia("(pointer:fine)").matches) campoRef.current?.focus({ preventScroll: true });
  }, [editando]);

  // Foto ou PDF: o texto vai para o campo, para a pessoa conferir antes de analisar.
  async function extrair(tipoArquivo, arquivos) {
    if (!arquivos?.length) return;
    setStatus(null);
    try {
      let texto;
      if (tipoArquivo === "pdf") {
        setExtraindo({ msg: "Abrindo o PDF…", porcento: 5 });
        texto = await textoDoPdf(arquivos[0], (i, total) => setExtraindo({ msg: `Lendo a página ${i} de ${total}…`, porcento: Math.round(100 * i / total) }));
        if (texto.length < 80) return setStatus({ tipo: "erro", msg: "Esse PDF parece ser uma imagem escaneada, sem texto para copiar. Use Foto do contrato: tire um print ou uma foto de cada página." });
      } else {
        setExtraindo({ msg: "Preparando a leitura da foto…", porcento: 3 });
        texto = await textoDasFotos([...arquivos], (i, total, p) => setExtraindo({ msg: `Lendo a foto ${i} de ${total}…`, porcento: Math.round(100 * (i - 1 + p) / total) }));
        if (texto.length < 80) return setStatus({ tipo: "erro", msg: "Não deu para ler o texto da foto. Tente com mais luz, o papel reto e a página inteira aparecendo." });
      }
      setCampo(c => (c.trim() ? c.trim() + "\n\n" : "") + texto);
      toast({ msg: tipoArquivo === "pdf" ? "Texto do PDF pronto. Confira abaixo e toque em Analisar contrato."
        : "Texto da foto pronto. Confira abaixo: a leitura pode trocar algumas letras.", tempo: 6000 });
    } catch (e) {
      console.error("extrair", e);
      setStatus({ tipo: "erro", msg: tipoArquivo === "pdf" ? "Não deu para abrir esse PDF. Ele pode estar protegido por senha." : "Não deu para ler a foto agora. Tente de novo." });
    } finally { setExtraindo(null); if (fotoRef.current) fotoRef.current.value = ""; if (pdfRef.current) pdfRef.current.value = ""; }
  }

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
    setLendo(true); setStatus(null);
    try {
      const r = await api("/api/analisar", { texto });
      // O resultado se abre num círculo a partir da lupa que estava flutuando.
      const l = document.querySelector(".lupa-voando")?.getBoundingClientRect();
      transicao(() => {
        setLendo(false); setUsuario(r.usuario); mostrar(r, texto);
        setStatus(r.cobrada ? null : { tipo: "erro", msg: "Parte da leitura falhou, então o resultado pode estar incompleto. Esta análise não foi cobrada: tente de novo daqui a pouco." });
      }, l ? l.left + l.width / 2 : undefined, l ? l.top + l.height / 2 : undefined);
      const n = r.pontos.length + (r.ocultos || 0);
      toast({ msg: n ? `Análise pronta: ${plural(n, "ponto para olhar", "pontos para olhar")}.` : "Análise pronta: nada grave encontrado." });
    } catch (e) {
      setStatus({ tipo: "erro", msg: <>{e.message} {e.codigo === "sem_creditos" && <Link to="/precos/">Ver planos</Link>}{e.codigo === "confirmar_email" && <Link to="/conta/">Reenviar link</Link>}</> });
      if (e.status === 401) setUsuario(null);
    } finally { setLendo(false); }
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
        {!editando && <button id="btTopo" className="btn destaque grande magnetico" onClick={comecar}>{exemplo ? "Analisar meu contrato" : "Analisar outro contrato"}</button>}
      </section>

      {(local || config.modoDev) && (
        <div className="wrap"><div className="teste" id="conta" aria-live="polite">
          {local ? <span>Modo de teste: a análise usa o seu Claude, sem login e sem créditos.</span>
            : !usuario ? <><span>Modo de teste</span><button className="btn" id="btDevEntrar" onClick={() => dev("/api/dev/entrar")}>Entrar sem senha</button></>
            : <><span>Modo de teste: {usuario.email}, {saldo}</span><button className="btn" id="btDevCredito" onClick={() => dev("/api/dev/creditos")}>+1 crédito</button><button className="btn" id="btSair" onClick={sair}>Sair</button></>}
        </div></div>
      )}

      {lendo && !local ? <Carregando texto={campo.trim()} /> : <>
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
          {!exemplo && !local && usuario && <Opiniao key={analise.resumo + total} />}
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
                    data-dica={(analise.pontos[t.i].risco === "alto" ? "Risco alto: " : "Atenção: ") + analise.pontos[t.i].titulo}
                    onClick={() => escolher(t.i, "nota")} onKeyDown={e => e.key === "Enter" && escolher(t.i, "nota")}>{t.texto}</mark>
                ))}
              </div>
            </>
          ) : (
            <>
              <h2 className="titulo-folha">Seu contrato</h2>
              {!local && <>
                <div className="entradas">
                  <button className="btn contorno grande" id="btFoto" onClick={() => fotoRef.current.click()} disabled={!!extraindo}>Foto do contrato</button>
                  <button className="btn contorno grande" id="btPdf" onClick={() => pdfRef.current.click()} disabled={!!extraindo}>Arquivo PDF</button>
                  <input ref={fotoRef} type="file" accept="image/*" multiple hidden onChange={e => extrair("foto", e.target.files)} />
                  <input ref={pdfRef} type="file" accept="application/pdf,.pdf" hidden onChange={e => extrair("pdf", e.target.files)} />
                </div>
                <p className="dica">Contrato em papel? Tire uma foto de cada página (pode escolher várias). A foto é lida no seu celular e não é enviada para lugar nenhum.</p>
                {extraindo && <div className="extraindo" role="status"><span>{extraindo.msg}</span><div className="barra-lendo"><i style={{ width: extraindo.porcento + "%" }} /></div></div>}
              </>}
              <label className="rotulo-campo" htmlFor="campo">{local ? "Cole o texto do contrato" : "Ou cole o texto"}</label>
              <textarea id="campo" ref={campoRef} value={campo} onChange={e => setCampo(e.target.value)} placeholder="Cole aqui o texto do contrato" />
              <p className={"contagem" + (n > LIMITE ? " passou" : "")} aria-live="polite">{contagem}</p>
              <p className="dica">Se quiser, apague nomes, CPFs e endereços antes de colar. A análise funciona do mesmo jeito, e o texto não fica guardado.</p>
              <div className="acoes">
                <button id="btAnalisar" className="btn destaque grande magnetico" onClick={analisar} disabled={lendo || !!extraindo}>{lendo ? "Lendo…" : "Analisar contrato"}</button>
                <button id="btExemplo" className="btn contorno grande" onClick={() => setCampo(EXEMPLO)}>Usar o exemplo</button>
                <button id="btCancelar" className="btn texto" onClick={() => { setEditando(false); setStatus(null); }}>Cancelar</button>
              </div>
              <Modal id="entrarAqui" aberto={pedirConta} aoFechar={() => setPedirConta(false)} titulo="Falta só criar sua conta">
                <p>A primeira análise é grátis e não pede cartão. O texto que você colou fica guardado aqui até você voltar.</p>
                <div className="modal-acoes">
                  <Link className="btn contorno" to="/entrar/?voltar=%2Fapp%2F">Já tenho conta</Link>
                  <Link className="btn destaque" to="/criar-conta/?voltar=%2Fapp%2F">Criar conta grátis</Link>
                </div>
              </Modal>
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
      </>}
    </main>
  );
}
