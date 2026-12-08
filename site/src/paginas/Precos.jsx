import { useState } from "react";
import { Link } from "react-router-dom";
import { useSessao } from "../sessao.jsx";
import { Aviso, Perguntas, useTitulo } from "../ui.jsx";
import { api, comVoltar, preco } from "../lib.js";

const DUVIDAS = [
  ["Qual opção escolher?", "Vai assinar um contrato só? A avulsa resolve. Fecha contrato de vez em quando, com fornecedor, cliente ou aluguel? O pacote sai mais barato e não vence. Fecha contrato toda semana? O plano mensal tem o menor preço por análise."],
  ["Quais formas de pagamento posso usar?", "Na análise avulsa e no pacote: Pix, cartão de crédito ou boleto. No plano mensal: cartão de crédito, cobrado automaticamente todo mês."],
  ["Quando as análises entram no meu saldo?", "No Pix e no cartão, em poucos segundos depois da aprovação. No boleto, quando o banco confirmar o pagamento, o que pode levar até 3 dias úteis."],
  ["As análises do pacote vencem?", "Não. Elas ficam no seu saldo até você usar."],
  ["Como cancelo o plano mensal?", "Em Minha conta, no botão Cancelar plano mensal. Não há multa. As análises que já estão no seu saldo continuam valendo."],
  ["E se a análise der erro?", "Se a leitura falhar ou ficar incompleta, a análise não é cobrada e volta para o seu saldo automaticamente."],
  ["Posso pedir o dinheiro de volta?", "Sim. Você pode desistir de uma compra em até 7 dias, como garante o Código de Defesa do Consumidor. Fale com a gente pela página de contato."]
];

function Plano({ id, nome, para, dica, valor, unidade, cada, botao, destaque, usuario, comprar, ocupado }) {
  const classe = "btn grande cheio " + (destaque ? "destaque" : "contorno");
  return (
    <div className={"op plano" + (destaque ? " aceso" : "")}>
      <div><h3>{nome}</h3><p className="para">{para}</p>{dica && <p className="dica">{dica}</p>}</div>
      <div><p className="valor">{valor}{unidade && <small>{unidade}</small>}</p>{cada && <p className="cada">{cada}</p>}</div>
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
  const p = config.produtos;
  const cada = x => preco(Math.round(x.centavos / x.creditos));

  async function comprar(id) {
    setOcupado(id); setAviso(null);
    try { const { url } = await api("/api/pagamento/comprar", { produto: id }); location.href = url; }
    catch (e) { setAviso({ tipo: "erro", msg: e.message }); setOcupado(""); }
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
              <div><h3>Primeira análise</h3><p className="para">Os 3 pontos mais graves, sem cartão.</p></div>
              <div><p className="valor">Grátis</p></div>
              <Link className="btn grande cheio contorno" to={usuario ? "/app/" : "/criar-conta/"}>{usuario ? "Analisar um contrato" : "Começar grátis"}</Link>
            </div>
            <Plano id="avulsa" nome="Um contrato" para="Chegou um contrato e você quer ler hoje." valor={preco(p.avulsa.centavos)}
              cada="Pix, cartão ou boleto" botao="Comprar 1 análise" usuario={usuario} comprar={comprar} ocupado={ocupado} />
            <Plano id="pacote" nome={`Pacote com ${p.pacote.creditos}`} para="Para usar aos poucos. As análises não vencem." valor={cada(p.pacote)} unidade="cada"
              cada={`${preco(p.pacote.centavos)} de uma vez`} botao="Comprar pacote" usuario={usuario} comprar={comprar} ocupado={ocupado} />
            <Plano id="mensal" nome="Mensal" para={`${p.mensal.creditos} análises por mês. As que sobram ficam no saldo.`} dica="O mais barato se você fecha contrato toda semana" destaque
              valor={cada(p.mensal)} unidade="cada" cada={`${preco(p.mensal.centavos)} por mês no cartão, cancele quando quiser`} botao="Assinar o mensal" usuario={usuario} comprar={comprar} ocupado={ocupado} />
          </div>
        )}

        <div className="incluso">
          <div><h3>Seu contrato não fica guardado</h3><p>O texto é lido, analisado e descartado.</p></div>
          <div><h3>Pagamento pelo Mercado Pago</h3><p>A Lupa não vê nem guarda os dados do seu cartão.</p></div>
          <div><h3>Se a análise falhar, não cobra</h3><p>A análise volta para o seu saldo sozinha.</p></div>
        </div>
      </section>

      <section className="wrap secao">
        <div className="cabeca"><h2>Dúvidas sobre pagamento</h2></div>
        <Perguntas itens={DUVIDAS} />
      </section>
    </main>
  );
}
