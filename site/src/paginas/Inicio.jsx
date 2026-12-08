import { Link } from "react-router-dom";
import Lanterna from "./Lanterna.jsx";
import { Icone } from "../icones.jsx";
import { useSessao } from "../sessao.jsx";
import { Perguntas, useTitulo } from "../ui.jsx";
import { preco } from "../lib.js";

const ACHADOS = [
  ["multa", "Multa alta para sair", "Porcentagem sobre todo o tempo que falta, ou multa diária sem limite.", "alto"],
  ["balanca", "Regras de um lado só", "Eles podem sair ou mudar o preço quando quiserem. Você, não.", "alto"],
  ["escudo", "Responsabilidade só sua", "A outra parte não responde por atraso ou erro, e você responde por tudo.", "alto"],
  ["renovacao", "Renovação automática", "Com aviso prévio tão longo que é fácil perder o prazo.", "atencao"],
  ["foro", "Foro em outra cidade", "Se der problema, você teria que se defender longe de casa.", "atencao"],
  ["reajuste", "Reajuste livre", "O preço sobe quando eles quiserem, pelo índice que escolherem.", "atencao"]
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
  const produtos = Object.values(config.produtos || {});
  const menor = produtos.length ? Math.min(...produtos.map(p => Math.round(p.centavos / p.creditos))) : null;

  return (
    <main>
      <section className="heroi">
        <div className="wrap heroi-grade">
          <div className="heroi-texto">
            <h1>Todo contrato tem uma parte no escuro.</h1>
            <p className="sub">Cole o texto e a Lupa acende as cláusulas que podem te prejudicar, explica cada uma em português simples e diz o que pedir para mudar.</p>
            <div className="botoes">
              <Link className="btn destaque grande" to={comecar}>Analisar meu contrato grátis</Link>
              <Link className="btn contorno grande" to="/app/">Ver um exemplo</Link>
            </div>
            <ul className="garantias"><li>Primeira análise grátis</li><li>Sem cartão</li><li>O contrato não fica guardado</li></ul>
          </div>
          <Lanterna />
        </div>
      </section>

      <p className="wrap tipos">Funciona com contrato de prestação de serviço, aluguel comercial, fornecedor, agência de marketing, parceria e maquininha.</p>

      <section className="wrap secao" id="procura">
        <div className="cabeca"><h2>O que a Lupa encontra</h2><p>As cláusulas que mais pegam pequenas empresas de surpresa.</p></div>
        <div className="achados">
          {ACHADOS.map(([icone, titulo, texto, risco]) => (
            <article className="achado" key={icone}>
              <Icone nome={icone} />
              <div><h3>{titulo}</h3><p>{texto}</p></div>
              <span className={"selo " + risco}>{risco === "alto" ? "Risco alto" : "Atenção"}</span>
            </article>
          ))}
        </div>
        <p className="mais">E também anexos que você nunca viu, assinatura sem comprovação, emprego disfarçado, pedido mínimo e mais.</p>
      </section>

      <section className="wrap secao" id="como">
        <div className="cabeca"><h2>Como funciona</h2><p>Três passos. Nenhum exige entender de leis.</p></div>
        <ol className="passos">
          {PASSOS.map(([icone, titulo, texto], i) => (
            <li key={icone}><span className="numero">{i + 1}</span><Icone nome={icone} /><h3>{titulo}</h3><p>{texto}</p></li>
          ))}
        </ol>
      </section>

      <section className="wrap" id="precos">
        <div className="preco-faixa">
          <div>
            <h2>A primeira análise é grátis</h2>
            <p id="precoTexto">{menor ? `Depois, a partir de ${preco(menor)} por análise. Sem fidelidade.` : "Depois, pague só quando precisar: por análise, em pacote ou no plano mensal."}</p>
          </div>
          <Link className="btn contorno grande" to="/precos/">Ver preços</Link>
        </div>
      </section>

      <section className="wrap secao" id="duvidas">
        <div className="cabeca"><h2>Dúvidas frequentes</h2></div>
        <Perguntas itens={DUVIDAS} />
      </section>

      <section className="chamada">
        <div className="wrap">
          <h2>Vai assinar um contrato esta semana?</h2>
          <p>Acenda a luz antes. A primeira análise é por nossa conta.</p>
          <Link className="btn destaque grande" to={comecar}>Analisar meu contrato grátis</Link>
        </div>
      </section>
    </main>
  );
}
