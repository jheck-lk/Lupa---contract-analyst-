import { useState } from "react";
import { Link } from "react-router-dom";
import { Icone } from "../icones.jsx";
import { useSessao } from "../sessao.jsx";
import { Aviso, Perguntas, useTitulo } from "../ui.jsx";
import { api, comVoltar, preco } from "../lib.js";
import { Modal } from "../efeitos.jsx";

const DUVIDAS = [
  ["Qual opção escolher?", "Vai assinar um contrato só? A avulsa resolve. Fecha contrato de vez em quando, com fornecedor, cliente ou aluguel? O pacote sai mais barato e não vence. Fecha contrato toda semana? O plano mensal tem o menor preço por análise."],
  ["Quais formas de pagamento posso usar?", "Na análise avulsa e no pacote: Pix, cartão de crédito ou boleto. No plano mensal: cartão de crédito, cobrado automaticamente todo mês."],
  ["Quando as análises entram no meu saldo?", "No Pix e no cartão, em poucos segundos depois da aprovação. No boleto, quando o banco confirmar o pagamento, o que pode levar até 3 dias úteis."],
  ["As análises do pacote vencem?", "Não. Elas ficam no seu saldo até você usar."],
  ["Como cancelo o plano mensal?", "Em Minha conta, no botão Cancelar plano mensal. Não há multa. As análises que já estão no seu saldo continuam valendo."],
  ["E se a análise der erro?", "Se a leitura falhar ou ficar incompleta, a análise não é cobrada e volta para o seu saldo automaticamente."],
  ["Posso pedir o dinheiro de volta?", "Sim. Você pode desistir de uma compra em até 7 dias, como garante o Código de Defesa do Consumidor. Fale com a gente pela página de contato."]
];

function Plano({ id, icone, nome, para, valor, unidade, detalhe, economia, botao, destaque, usuario, comprar, ocupado }) {
  const classe = "btn grande cheio " + (destaque ? "destaque magnetico" : "contorno");
  return (
    <div className={"op plano" + (destaque ? " aceso" : "")}>
      <div className="op-nome"><Icone nome={icone} /><div><h3>{nome}</h3><p className="para">{para}</p></div></div>
      <div className="op-preco">
        <p className="valor">{valor}{unidade && <small>{unidade}</small>}</p>
        <p className="cada">{detalhe}</p>
        {economia && <p className="economia">{economia}</p>}
      </div>
      {usuario
        ? <button className={classe} data-comprar={id} disabled={ocupado === id} onClick={() => comprar(id)}>{ocupado === id ? "Abrindo pagamento…" : botao}</button>
        : <Link className={classe} to={comVoltar("/criar-conta/", "/precos/")}>{botao}</Link>}
    </div>
  );
}

export default function Precos() {
  useTitulo("Preços");
  const { config, usuario } = useSessao();
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState("");
  const [emBreve, setEmBreve] = useState(false);
  const [kiwify, setKiwify] = useState(null);
  const p = config.produtos;
  const cada = x => preco(Math.round(x.centavos / x.creditos));
  // Quanto sai mais barato que comprar as mesmas análises avulsas.
  const economia = x => { const r = Math.round((1 - x.centavos / x.creditos / p.avulsa.centavos) * 100); return r > 0 ? `${r}% mais barato que a avulsa` : null; };

  async function comprar(id) {
    setOcupado(id); setAviso(null);
    try {
      const r = await api("/api/pagamento/comprar", { produto: id });
      // Na Kiwify, a compra é achada pelo e-mail: avisa antes de abrir o pagamento.
      if (r.pagadora === "Kiwify") { setKiwify(r); setOcupado(""); return; }
      location.href = r.url;
    }
    catch (e) {
      setOcupado("");
      if (e.codigo === "pagamento_em_breve") setEmBreve(true);
      else setAviso({ tipo: "erro", msg: e.message });
    }
  }

  return (
    <main>
      <section className="wrap secao topo-pagina">
        <div className="cabeca">
          <h1 className="titulo-pagina">Quanto custa</h1>
          <p>Você paga por contrato lido, sem fidelidade. A primeira análise é por nossa conta e mostra os 3 pontos mais graves. As pagas mostram todos, cada um com o que pedir para mudar.</p>
        </div>

        <Aviso id="avisoPlanos" aviso={aviso || (usuario && config.pagamentoAtivo === false ? { tipo: "info", msg: "Os pagamentos ainda estão sendo configurados. Volte em breve." } : null)} />

        {p?.avulsa && (
          <div className="planos" id="planos">
            <div className="op gratis">
              <div className="op-nome"><Icone nome="gratis" /><div><h3>Primeira análise</h3><p className="para">Para conhecer a Lupa. Mostra os 3 pontos mais graves.</p></div></div>
              <div className="op-preco"><p className="valor">Grátis</p><p className="cada">Sem cartão</p></div>
              <Link className="btn grande cheio contorno" to={usuario ? "/app/" : "/criar-conta/"}>{usuario ? "Analisar um contrato" : "Começar grátis"}</Link>
            </div>
            <Plano id="avulsa" icone="folha" nome="Um contrato" para="Chegou um contrato e você quer ler hoje." valor={preco(p.avulsa.centavos)}
              detalhe="1 análise completa" botao="Comprar 1 análise" usuario={usuario} comprar={comprar} ocupado={ocupado} />
            <Plano id="pacote" icone="pilha" nome={`Pacote com ${p.pacote.creditos}`} para="Paga uma vez e usa aos poucos. As análises não vencem." valor={preco(p.pacote.centavos)}
              detalhe={`${p.pacote.creditos} análises, ${cada(p.pacote)} cada`} economia={economia(p.pacote)} botao="Comprar pacote" usuario={usuario} comprar={comprar} ocupado={ocupado} />
            <Plano id="mensal" icone="calendario" nome="Plano mensal" para={`Para quem fecha contrato toda semana. Todo mês entram ${p.mensal.creditos} análises; as que sobram ficam. Cancele quando quiser.`} destaque
              valor={preco(p.mensal.centavos)} unidade="/mês" detalhe={`${p.mensal.creditos} análises por mês, ${cada(p.mensal)} cada`} economia={economia(p.mensal)} botao="Assinar o plano mensal" usuario={usuario} comprar={comprar} ocupado={ocupado} />
          </div>
        )}

        <div className="incluso">
          <div><Icone nome="cadeado" /><h3>Seu contrato não fica guardado</h3><p>O texto é lido, analisado e descartado.</p></div>
          <div><Icone nome="cartao" /><h3>Pix, cartão ou boleto</h3><p>Pelo {config.pagadora || "Stripe"}. A Lupa não vê os dados do seu cartão. O plano mensal é só no cartão.</p></div>
          <div><Icone nome="devolver" /><h3>Se a análise falhar, não cobra</h3><p>A análise volta para o seu saldo sozinha.</p></div>
        </div>
      </section>

      <section className="wrap secao">
        <div className="cabeca"><h2>Dúvidas sobre pagamento</h2></div>
        <Perguntas itens={DUVIDAS} />
      </section>
      <Modal id="modalKiwify" aberto={Boolean(kiwify)} aoFechar={() => setKiwify(null)} titulo="Use o mesmo e-mail no pagamento">
        <p>O pagamento é feito na Kiwify. Para as análises entrarem na sua conta, use este e-mail lá:</p>
        <p className="email-destaque"><strong>{kiwify?.email}</strong></p>
        <p className="fraco">Depois de pagar, volte para Minha conta. Pix e cartão entram em poucos minutos.</p>
        <div className="modal-acoes">
          <button className="btn contorno" onClick={() => setKiwify(null)}>Voltar</button>
          <a className="btn destaque" id="btIrKiwify" href={kiwify?.url}>Ir para o pagamento</a>
        </div>
      </Modal>
      <Modal id="modalEmBreve" aberto={emBreve} aoFechar={() => setEmBreve(false)} titulo="O pagamento abre em breve">
        <p>Anotamos que você quer esse plano. Assim que o pagamento estiver funcionando, avisamos no seu e-mail.</p>
        <div className="modal-acoes">
          <button className="btn cheio" onClick={() => setEmBreve(false)}>Entendi</button>
        </div>
      </Modal>
    </main>
  );
}
