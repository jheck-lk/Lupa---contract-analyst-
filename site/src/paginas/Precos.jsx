import { useState } from "react";
import { Link } from "react-router-dom";
import { Icone } from "../icones.jsx";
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

function Plano({ id, icone, nome, para, valor, mes, cada, itens, botao, destaque, usuario, comprar, ocupado }) {
  return (
    <article className={"plano" + (destaque ? " aceso" : "")}>
      {destaque && <span className="selo amarelo fita">Menor preço por análise</span>}
      <Icone nome={icone} />
      <h3>{nome}</h3>
      <p className="para">{para}</p>
      <p className="valor">{valor}{mes && <small>/mês</small>}</p>
      <p className="cada">{cada}</p>
      <ul>{itens.map(t => <li key={t}>{t}</li>)}</ul>
      {usuario
        ? <button className={"btn grande cheio " + (destaque ? "destaque" : "contorno")} data-comprar={id} disabled={ocupado === id} onClick={() => comprar(id)}>{ocupado === id ? "Abrindo pagamento…" : botao}</button>
        : <Link className={"btn grande cheio " + (destaque ? "destaque" : "contorno")} to={comVoltar("/criar-conta/", "/precos/")}>{botao}</Link>}
    </article>
  );
}

export default function Precos() {
  useTitulo("Preços");
  const { config, usuario } = useSessao();
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState("");
  const p = config.produtos;

  async function comprar(id) {
    setOcupado(id); setAviso(null);
    try { const { url } = await api("/api/pagamento/comprar", { produto: id }); location.href = url; }
    catch (e) { setAviso({ tipo: "erro", msg: e.message }); setOcupado(""); }
  }

  return (
    <main>
      <section className="wrap secao topo-pagina">
        <div className="cabeca centro">
          <h1 className="titulo-pagina">Comece de graça. Pague só quando precisar.</h1>
          <p>A primeira análise mostra os 3 pontos mais graves do contrato, sem cartão. Para ver todos, escolha um dos planos abaixo.</p>
        </div>

        <div className="gratis">
          <div><h3>Sua primeira análise é grátis</h3><p>Os 3 pontos mais graves, explicados, com o que pedir para mudar.</p></div>
          <Link className="btn destaque grande" to={usuario ? "/app/" : "/criar-conta/"}>{usuario ? "Analisar um contrato" : "Começar grátis"}</Link>
        </div>

        <Aviso id="avisoPlanos" aviso={aviso || (usuario && config.pagamentoAtivo === false ? { tipo: "info", msg: "Os pagamentos ainda estão sendo configurados. Volte em breve." } : null)} />

        {p?.avulsa && (
          <div className="planos" id="planos">
            <Plano id="avulsa" icone="folha" nome="Avulsa" para="Para um contrato que chegou agora" valor={preco(p.avulsa.centavos)} cada="por análise"
              itens={["Todos os pontos encontrados", "O que pedir para mudar em cada um", "Contratos de até 25 páginas", "Pix, cartão ou boleto"]} botao="Comprar 1 análise" usuario={usuario} comprar={comprar} ocupado={ocupado} />
            <Plano id="mensal" icone="calendario" nome="Mensal" para="Para quem fecha contrato toda semana" valor={preco(p.mensal.centavos)} mes destaque
              cada={`${p.mensal.creditos} análises por mês, ${preco(Math.round(p.mensal.centavos / p.mensal.creditos))} cada`}
              itens={["Tudo da avulsa", "As análises que sobram continuam no saldo", "Cancele quando quiser, sem multa", "Cobrança no cartão"]} botao="Assinar o mensal" usuario={usuario} comprar={comprar} ocupado={ocupado} />
            <Plano id="pacote" icone="pilha" nome="Pacote" para="Para usar aos poucos, sem mensalidade" valor={preco(p.pacote.centavos)}
              cada={`${p.pacote.creditos} análises, ${preco(Math.round(p.pacote.centavos / p.pacote.creditos))} cada`}
              itens={["Tudo da avulsa", "As análises não vencem", "Sem mensalidade", "Pix, cartão ou boleto"]} botao="Comprar pacote" usuario={usuario} comprar={comprar} ocupado={ocupado} />
          </div>
        )}

        <div className="confianca-linha">
          <span><Icone nome="cadeado" />Seu contrato não fica guardado</span>
          <span><Icone nome="pagamento" />Pagamento seguro pelo Mercado Pago</span>
          <span><Icone nome="lixeira" />Apague a conta quando quiser</span>
        </div>
      </section>

      <section className="wrap secao">
        <div className="cabeca centro"><h2>Dúvidas sobre pagamento</h2></div>
        <Perguntas itens={DUVIDAS} />
      </section>
    </main>
  );
}
