import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSessao } from "../sessao.jsx";
import { Aviso, CampoSenha, useOcupado, useTitulo } from "../ui.jsx";
import { api, comVoltar, dataBR, preco } from "../lib.js";
import { Modal, useToast } from "../efeitos.jsx";

const VOLTA_PAGAMENTO = {
  aprovado: { tipo: "ok", msg: "Pagamento aprovado. Suas análises entram no saldo em alguns segundos." },
  pendente: { tipo: "info", msg: "Pagamento em análise. Pix e boleto podem levar um tempo para compensar. As análises entram assim que o pagamento for confirmado." },
  recusado: { tipo: "erro", msg: "O pagamento não foi aprovado e nada foi cobrado. Tente de novo ou use outra forma de pagamento." }
};

function Bloco({ titulo, texto, perigo, children }) {
  return <section className={"bloco" + (perigo ? " perigo" : "")}><div><h2>{titulo}</h2><p>{texto}</p></div><div>{children}</div></section>;
}

export default function Conta() {
  useTitulo("Minha conta");
  const { usuario: u, setUsuario, recarregar, config } = useSessao();
  const navegar = useNavigate();
  const [geral, setGeral] = useState(null);
  const [compras, setCompras] = useState(null);
  const [senhas, setSenhas] = useState({ atual: "", nova: "" });
  const [avisoSenha, setAvisoSenha] = useState(null), [avisoExcluir, setAvisoExcluir] = useState(null);
  const [confirma, setConfirma] = useState("");
  const [excluida, setExcluida] = useState(false);
  const [ocupado, rodar] = useOcupado();
  const [qual, setQual] = useState("");
  const [confirmaCancelar, setConfirmaCancelar] = useState(false);
  const toast = useToast();
  const vai = (nome, fn) => { setQual(nome); return rodar(fn); };

  useEffect(() => { if (u === null && !excluida) navegar(comVoltar("/entrar/", "/conta/"), { replace: true }); }, [u, excluida, navegar]);

  // Volta da página de pagamento: mostra o aviso e atualiza o saldo algumas vezes, porque a confirmação pode chegar depois.
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const volta = VOLTA_PAGAMENTO[q.get("pagamento")] || (q.has("assinatura") ? { tipo: "info", msg: "Assinatura recebida. Ela fica ativa assim que a primeira cobrança for confirmada." } : null);
    if (!volta) return;
    setGeral(volta);
    history.replaceState(history.state, "", location.pathname);
    const t = [3000, 6000, 12000].map(ms => setTimeout(recarregar, ms));
    return () => t.forEach(clearTimeout);
  }, [recarregar]);

  useEffect(() => {
    if (!u) return;
    api("/api/conta/compras").then(setCompras, () => setCompras(false));
  }, [u?.email]); // eslint-disable-line react-hooks/exhaustive-deps

  if (excluida) return (
    <main className="wrap texto-longo"><h1>Conta excluída</h1><p>Seus dados foram apagados. Obrigado por ter usado a Lupa.</p><p><Link className="btn contorno" to="/">Voltar ao início</Link></p></main>
  );
  if (!u) return <main className="wrap conta"><p className="fraco">Carregando…</p></main>;

  const porMes = config.produtos?.mensal?.creditos || "as";
  const entra = [u.temGoogle && "Google", u.temSenha && "e-mail e senha"].filter(Boolean).join(" ou ");

  async function reenviar() {
    try { const d = await vai("reenviar", () => api("/api/reenviar-confirmacao", {}));
      if (d.linkDev) setGeral({ tipo: "ok", msg: <>Link enviado. Modo de teste: <a href={d.linkDev}>abrir o link</a></> });
      else toast({ msg: "Link enviado. Confira sua caixa de entrada e o spam." }); }
    catch (e) { setGeral({ tipo: "erro", msg: e.message }); }
  }
  async function cancelar() {
    try { setUsuario(await vai("cancelar", () => api("/api/pagamento/cancelar-assinatura", {}))); setConfirmaCancelar(false); toast({ msg: "Plano mensal cancelado. Nenhuma nova cobrança será feita." }); }
    catch (e) { setConfirmaCancelar(false); toast({ tipo: e.codigo === "cancelar_na_kiwify" ? "info" : "erro", msg: e.message, tempo: e.codigo === "cancelar_na_kiwify" ? 15000 : undefined }); }
  }
  async function sair() {
    await api("/api/sair", {}).catch(() => {});
    window.google?.accounts.id.disableAutoSelect();
    location.href = "/";
  }
  async function salvarSenha(e) {
    e.preventDefault();
    try {
      await vai("senha", () => api("/api/conta/senha", senhas));
      setSenhas({ atual: "", nova: "" }); await recarregar();
      setAvisoSenha({ tipo: "ok", msg: "Senha salva." });
    } catch (err) { setAvisoSenha({ tipo: "erro", msg: err.message }); }
  }
  async function excluir(e) {
    e.preventDefault();
    if (confirma.trim().toUpperCase() !== "EXCLUIR") return setAvisoExcluir({ tipo: "erro", msg: "Digite EXCLUIR para confirmar." });
    try { await vai("excluir", () => api("/api/conta/excluir", { confirmacao: confirma })); setExcluida(true); setUsuario(null); }
    catch (err) { setAvisoExcluir({ tipo: "erro", msg: err.message }); }
  }
  const ocupadoCom = nome => ocupado && qual === nome;

  return (
    <main className="wrap conta" id="conta">
      <div className="conta-topo">
        <h1>Minha conta</h1>
        <Link className="btn destaque" to="/app/">Analisar contrato</Link>
      </div>
      <Aviso id="avisoGeral" aviso={geral} role="status" />
      {!u.emailConfirmado && u.gratisDisponivel && (
        <div className="aviso info" id="avisoEmail">
          Confirme seu e-mail para liberar a análise grátis. Mandamos o link para <strong>{u.email}</strong>.
          <div><button className="btn contorno" id="btReenviar" onClick={reenviar} disabled={ocupadoCom("reenviar")}>{ocupadoCom("reenviar") ? "Enviando…" : "Reenviar link"}</button></div>
        </div>
      )}

      <Bloco titulo="Saldo" texto="O que você ainda pode usar.">
        <p className="saldo"><span>{u.creditos}</span> {u.creditos === 1 ? "análise completa" : "análises completas"}</p>
        <p className="fraco" id="saldoGratis">{u.gratisDisponivel ? (u.emailConfirmado ? "Mais a sua análise grátis, ainda não usada." : "Mais a sua análise grátis, liberada depois de confirmar o e-mail.") : "Sua análise grátis já foi usada."}</p>
        <div className="linha-botoes"><Link className="btn contorno" to="/precos/">Comprar análises</Link></div>
      </Bloco>

      <Bloco titulo="Plano mensal" texto={`Cobrado todo mês no cartão, pelo ${config.pagadora || "Stripe"}.`}>
        {u.assinatura === "ativa" ? <>
          <p><span className="selo ok">Ativo</span></p>
          <p className="mais-espaco">A cada cobrança entram {porMes} análises no seu saldo. As que sobram continuam valendo.</p>
          <div className="linha-botoes"><button className="btn contorno" id="btCancelar" onClick={() => setConfirmaCancelar(true)}>Cancelar plano mensal</button></div>
        </> : u.assinatura === "pendente" ? <>
          <p><span className="selo neutro">Aguardando confirmação</span></p>
          <p className="mais-espaco">A primeira cobrança ainda está sendo processada.</p>
          <div className="linha-botoes"><button className="btn contorno" id="btCancelar" onClick={() => setConfirmaCancelar(true)}>Cancelar</button></div>
        </> : <>
          <p className="fraco">Você não tem plano mensal.</p>
          <div className="linha-botoes"><Link className="btn contorno" to="/precos/">Ver planos</Link></div>
        </>}
      </Bloco>

      <Modal id="modalCancelar" aberto={confirmaCancelar} aoFechar={() => setConfirmaCancelar(false)} titulo="Cancelar o plano mensal?">
        <p>Nenhuma nova cobrança será feita. As análises que já estão no seu saldo continuam valendo, sem prazo.</p>
        <div className="modal-acoes">
          <button className="btn contorno" onClick={() => setConfirmaCancelar(false)}>Manter o plano</button>
          <button className="btn perigo" id="btConfirmaCancelar" onClick={cancelar} disabled={ocupadoCom("cancelar")}>{ocupadoCom("cancelar") ? "Cancelando…" : "Cancelar plano"}</button>
        </div>
      </Modal>

      <Bloco titulo="Compras" texto="O recibo de cada compra chega no seu e-mail.">
        <div className="tabela" id="compras">
          {compras === null ? <p className="fraco">Carregando…</p>
            : compras === false ? <p className="fraco">Não deu para carregar as compras agora.</p>
            : !compras.length ? <p className="fraco">Nenhuma compra ainda.</p>
            : <table><thead><tr><th>Data</th><th>Item</th><th>Valor</th></tr></thead><tbody>
                {compras.map((x, k) => <tr key={k}><td>{dataBR(x.criado_em)}</td><td>{x.nome}</td><td>{preco(x.valor_centavos)}</td></tr>)}
              </tbody></table>}
        </div>
      </Bloco>

      <Bloco titulo="Seus dados" texto="Só guardamos o necessário para a conta funcionar. Nunca guardamos seus contratos.">
        <dl className="dados" id="dados">
          <div><dt>Nome</dt><dd>{u.nome || "Não informado"}</dd></div>
          <div><dt>E-mail</dt><dd>{u.email}{!u.emailConfirmado && <> <span className="selo atencao">não confirmado</span></>}</dd></div>
          <div><dt>Como você entra</dt><dd>{entra}</dd></div>
          <div><dt>Conta criada em</dt><dd>{dataBR(u.criadoEm)}</dd></div>
        </dl>
      </Bloco>

      <Bloco titulo="Senha" texto={u.temSenha ? "Troque a senha quando quiser. As outras sessões são encerradas." : "Você entra pelo Google. Se quiser, crie uma senha para entrar também com e-mail."}>
        <form className="form-curto" onSubmit={salvarSenha} noValidate>
          {u.temSenha && <div className="campo"><label htmlFor="atual">Senha atual</label><input id="atual" type="password" autoComplete="current-password" value={senhas.atual} onChange={e => setSenhas({ ...senhas, atual: e.target.value })} /></div>}
          <CampoSenha id="nova" rotulo="Nova senha" autoComplete="new-password" value={senhas.nova} onChange={e => setSenhas({ ...senhas, nova: e.target.value })} ajuda="Pelo menos 8 caracteres." />
          <Aviso id="avisoSenha" aviso={avisoSenha} />
          <div><button className="btn contorno" id="btSenha" disabled={ocupadoCom("senha")}>{ocupadoCom("senha") ? "Salvando…" : u.temSenha ? "Salvar senha" : "Criar senha"}</button></div>
        </form>
      </Bloco>

      <Bloco titulo="Sair" texto="Encerra a sessão neste aparelho.">
        <button className="btn contorno" id="btSair" onClick={sair}>Sair da conta</button>
      </Bloco>

      <Bloco titulo="Excluir conta" texto="Não dá para desfazer." perigo>
        <form className="form-curto" onSubmit={excluir} noValidate>
          <p>Apagamos sua conta, seu saldo e seus dados de acesso. Se você tiver o plano mensal, ele é cancelado antes. Os registros de pagamento ficam guardados pelo prazo que a lei fiscal exige, sem ligação com você.</p>
          <div className="campo"><label htmlFor="confirmaExcluir">Digite EXCLUIR para confirmar</label><input id="confirmaExcluir" type="text" autoComplete="off" autoCapitalize="characters" value={confirma} onChange={e => setConfirma(e.target.value)} /></div>
          <Aviso id="avisoExcluir" aviso={avisoExcluir} />
          <div><button className="btn perigo" id="btExcluir" disabled={ocupadoCom("excluir")}>{ocupadoCom("excluir") ? "Excluindo…" : "Excluir minha conta"}</button></div>
        </form>
      </Bloco>
    </main>
  );
}
