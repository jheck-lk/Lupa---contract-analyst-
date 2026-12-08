import { Link } from "react-router-dom";
import Lanterna from "./Lanterna.jsx";
import { Icone } from "../icones.jsx";
import { useSessao } from "../sessao.jsx";
import { Perguntas, useTitulo } from "../ui.jsx";
import { preco } from "../lib.js";

const ACHADOS = [
  ["Multa alta para sair", "Porcentagem sobre todo o tempo que falta, ou multa diária sem limite.", "alto"],
  ["Regras de um lado só", "Eles podem sair ou mudar o preço quando quiserem. Você, não.", "alto"],
  ["Responsabilidade só sua", "A outra parte não responde por atraso ou erro, e você responde por tudo.", "alto"],
  ["Renovação automática", "Com aviso prévio tão longo que é fácil perder o prazo.", "atencao"],
  ["Foro em outra cidade", "Se der problema, você teria que se defender longe de casa.", "atencao"],
  ["Reajuste livre", "O preço sobe quando eles quiserem, pelo índice que escolherem.", "atencao"]
];

const PASSOS = [
  ["colar", "Cole o contrato", "Copie o texto do PDF ou do e-mail e cole na Lupa."],
  ["ler", "A Lupa lê até o fim", "Cláusula por cláusula, até a última página, onde as armadilhas costumam ficar."],
  ["negociar", "Negocie com o texto pronto", "Cada ponto vem explicado, com a frase que você pode propor no lugar."]
];

const DUVIDAS = [
  ["A Lupa substitui um advogado?", "Não. A Lupa é uma leitura de apoio feita por inteligência artificial: aponta o que merece atenção e explica em linguagem simples. Ela pode errar ou deixar passar algo. Em contrato de valor alto, ou se a outra parte não aceitar mudar, consulte um advogado."],
  ["Meu contrato fica guardado?", "Não. O texto é usado só para fazer a análise que você pediu e é descartado em seguida. Guardamos apenas sua conta (nome e e-mail), as compras e os registros de acesso que a lei exige."],
  ["Que tipos de contrato ela lê?", "Contratos em português entre empresas ou com prestadores: prestação de serviço, aluguel de ponto comercial, fornecedor, parceria, representação comercial, maquininha e plataformas. Até umas 25 páginas por análise."],
  ["Como colo um contrato que está em PDF?", "Abra o PDF, selecione todo o texto, copie e cole na Lupa. Se o PDF for uma foto ou escaneado, o texto não copia: por enquanto a Lupa lê só texto."]
];

export default function Inicio() {
  useTitulo("");
  const { usuario, config } = useSessao();
  const comecar = usuario ? "/app/" : "/criar-conta/";
  const p = config.produtos;
  const cada = x => preco(Math.round(x.centavos / x.creditos));

  return (
    <main>
      <section className="heroi">
        <div className="wrap heroi-grade">
          <div className="heroi-texto">
            <h1>Leia o contrato antes de assinar.</h1>
            <p className="sub">Cole o texto. A Lupa acende as cláusulas que podem te prejudicar, explica em português simples e diz o que pedir para mudar.</p>
            <div className="botoes">
              <Link className="btn destaque grande magnetico" to={comecar}>Analisar um contrato grátis</Link>
            </div>
            <p className="nota-preco" id="precoTexto">
              {p?.avulsa ? <>A primeira é grátis, sem cartão. Depois, {preco(p.avulsa.centavos)} por contrato. <Link to="/precos/">Ver preços</Link></> : "A primeira é grátis, sem cartão."}
            </p>
          </div>
          <Lanterna />
        </div>
      </section>

      <section className="wrap secao divisa" id="procura">
        <div className="cabeca"><h2>O que a Lupa procura</h2><p>As cláusulas que mais pegam pequenas empresas de surpresa. Funciona com prestação de serviço, aluguel comercial, fornecedor, agência, parceria e maquininha.</p></div>
        <ul className="achados">
          {ACHADOS.map(([titulo, texto, risco]) => (
            <li key={titulo}>
              <span className={"risco " + risco}>{risco === "alto" ? "Risco alto" : "Atenção"}</span>
              <h3>{titulo}</h3><p>{texto}</p>
            </li>
          ))}
        </ul>
        <p className="mais">E também anexos que você nunca viu, assinatura sem comprovação, emprego disfarçado, pedido mínimo e mais.</p>
      </section>

      <section className="wrap secao" id="como">
        <div className="cabeca"><h2>Como funciona</h2></div>
        <ol className="passos">
          {PASSOS.map(([icone, titulo, texto]) => <li key={icone}><Icone nome={icone} /><h3>{titulo}</h3><p>{texto}</p></li>)}
        </ol>
      </section>

      <section className="wrap secao" id="precos">
        <div className="cabeca"><h2>Quanto custa</h2><p>Você paga por contrato lido. Sem fidelidade.</p></div>
        {p?.avulsa && (
          <div className="preco-resumo">
            <div className="gr"><strong>Grátis</strong><span>a primeira análise, com os 3 pontos mais graves</span></div>
            <div><strong>{preco(p.avulsa.centavos)}</strong><span>por contrato, só quando precisar</span></div>
            <div><strong>{preco(p.mensal.centavos)}<small>/mês</small></strong><span>no plano mensal, com {p.mensal.creditos} análises todo mês ({cada(p.mensal)} cada)</span></div>
          </div>
        )}
        <div className="depois"><Link className="btn contorno" to="/precos/">Ver todos os preços</Link></div>
      </section>

      <section className="wrap secao" id="duvidas">
        <div className="cabeca"><h2>Dúvidas frequentes</h2></div>
        <Perguntas itens={DUVIDAS} />
      </section>

      <section className="chamada">
        <div className="wrap">
          <div><h2>Vai assinar um contrato esta semana?</h2><p>Leia com a Lupa antes. A primeira análise é por nossa conta.</p></div>
          <Link className="btn destaque grande magnetico" to={comecar}>Analisar um contrato grátis</Link>
        </div>
      </section>
    </main>
  );
}
