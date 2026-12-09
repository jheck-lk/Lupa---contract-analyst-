import { Link } from "react-router-dom";
import { useState } from "react";
import { Aviso, CaixaRobo, useOcupado, useRobo, useTitulo } from "../ui.jsx";
import { useSessao } from "../sessao.jsx";
import { api } from "../lib.js";

const ASSUNTOS = ["Dúvida", "Sugestão", "A análise errou", "Pagamento", "Privacidade", "Parceria"];

function FormContato() {
  const { usuario } = useSessao();
  const robo = useRobo();
  const [email, setEmail] = useState(""), [assunto, setAssunto] = useState(ASSUNTOS[0]), [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState(null), [enviado, setEnviado] = useState(false);
  const [ocupado, rodar] = useOcupado();

  async function enviar(e) {
    e.preventDefault();
    if (!usuario && !email.trim()) return setAviso({ tipo: "erro", msg: "Coloque um e-mail para a gente responder." });
    if (texto.trim().length < 5) return setAviso({ tipo: "erro", msg: "Escreva sua mensagem." });
    if (!usuario && robo.ativo && !robo.token()) return setAviso({ tipo: "erro", msg: "Espere a confirmação de que você não é um robô." });
    setAviso(null);
    try { await rodar(() => api("/api/contato", { email: email.trim(), assunto, texto, turnstile: robo.token() })); setEnviado(true); }
    catch (err) { setAviso({ tipo: "erro", msg: err.message }); robo.reset(); }
  }

  if (enviado) return <p className="aviso ok" id="contatoEnviado" role="status">Mensagem enviada. Respondemos em até 2 dias úteis{usuario ? ", no e-mail da sua conta" : ""}.</p>;
  return (
    <form className="form form-contato" id="formContato" onSubmit={enviar} noValidate>
      {usuario
        ? <p className="fraco">A resposta vai para o e-mail da sua conta.</p>
        : <div className="campo"><label htmlFor="contatoEmail">Seu e-mail</label><input id="contatoEmail" type="email" autoComplete="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} /></div>}
      <div className="campo"><label htmlFor="contatoAssunto">Assunto</label>
        <select id="contatoAssunto" value={assunto} onChange={e => setAssunto(e.target.value)}>{ASSUNTOS.map(a => <option key={a}>{a}</option>)}</select></div>
      <div className="campo"><label htmlFor="contatoTexto">Mensagem</label>
        <textarea id="contatoTexto" rows={5} maxLength={3000} value={texto} onChange={e => setTexto(e.target.value)} placeholder="Não cole o contrato aqui. Para analisar, use a página de análise." /></div>
      {!usuario && <CaixaRobo robo={robo} />}
      <Aviso id="avisoContato" aviso={aviso} />
      <button className="btn destaque grande" id="btContato" disabled={ocupado}>{ocupado ? "Enviando…" : "Enviar mensagem"}</button>
    </form>
  );
}

// Páginas de texto: quem somos, contato, termos, privacidade e "não encontrada".

export function Sobre() {
  useTitulo("Quem somos");
  return (
    <main className="wrap texto-longo sobre">
<h1>Quem somos</h1>
  <p className="abre">A Lupa existe porque quem tem um negócio pequeno assina contrato todo mês, quase nunca tem advogado e costuma descobrir a cláusula ruim só quando precisa sair.</p>

  <h2>Por que começamos</h2>
  <p>Multa de metade do contrato para cancelar, renovação automática com aviso de 90 dias, preço que sobe quando a outra parte quer. Essas cláusulas aparecem em contrato de agência, de aluguel, de fornecedor e de maquininha, escritas de um jeito que ninguém lê até o fim.</p>
  <p>Pagar um advogado para cada contrato de R$ 1.000 por mês não cabe no bolso de quase ninguém. Então fizemos uma ferramenta que lê o contrato inteiro, aponta o que pode te prejudicar e diz, em português simples, o que pedir para mudar.</p>

  <h2>O que a Lupa é, e o que não é</h2>
  <p>A Lupa é uma leitura de apoio feita por inteligência artificial. Ela ajuda você a entender o contrato e a chegar na negociação sabendo o que pedir.</p>
  <p>Ela não é um escritório de advocacia e não substitui um advogado. Pode errar ou deixar passar algo. Em contrato de valor alto, ou se a outra parte não aceitar mudar, procure um profissional. Dizemos isso em todo resultado porque é verdade.</p>

  <h2>Como cuidamos do que você envia</h2>
  <ul>
    <li>O texto do contrato é lido, analisado e descartado. Não guardamos o contrato nem o resultado.</li>
    <li>Usamos serviços de IA que não usam o que você envia para treinar os modelos deles.</li>
    <li>Você exclui sua conta quando quiser, em Minha conta, sem precisar pedir.</li>
    <li>O pagamento é feito no Stripe. A Lupa não vê nem guarda os dados do seu cartão.</li>
  </ul>

  <h2>Quem está por trás</h2>
  <p>A Lupa é um projeto independente, feito em Guarulhos (SP), e está em fase de teste. Cada opinião deixada no fim de uma análise é lida e ajuda a decidir o que melhorar primeiro.</p>

  <h2>Fale com a gente</h2>
  <p>Dúvida, sugestão ou um contrato que a Lupa leu errado: mande pela <Link to="/contato/">página de contato</Link>. Cada mensagem é lida por uma pessoa.</p>

  <div className="fim">
    <Link className="btn destaque grande" to="/app/">Analisar um contrato</Link>
    <Link className="btn contorno grande" to="/contato/">Contato</Link>
  </div>
    </main>
  );
}

export function Contato() {
  useTitulo("Contato");
  return (
    <main className="wrap texto-longo">
<h1>Fale com a gente</h1>
  <p>Escreva aqui embaixo. Respondemos no e-mail que você deixar, em até 2 dias úteis.</p>
  <FormContato />
  <h2>Antes de escrever</h2>
  <p>Muitas respostas já estão nas <Link to="/#duvidas">dúvidas frequentes</Link> e nas <Link to="/precos/">dúvidas sobre pagamento</Link>.</p>
  <h2>Pagamentos e reembolso</h2>
  <p>Diga o e-mail da sua conta e a data da compra. Você pode desistir de uma compra em até 7 dias.</p>
  <h2>Privacidade e seus dados</h2>
  <p>Para pedir uma cópia, correção ou exclusão dos seus dados, mande uma mensagem pelo formulário acima com o assunto Privacidade. Você também pode excluir a conta sozinho em <Link to="/conta/">Minha conta</Link>.</p>
  <h2>Não mande o contrato por e-mail</h2>
  <p>Para analisar um contrato, use a <Link to="/app/">página de análise</Link>. Lá o texto é lido e descartado em seguida.</p>
    </main>
  );
}

export function Termos() {
  useTitulo("Termos de Uso");
  return (
    <main className="wrap texto-longo legal">
<h1>Termos de Uso</h1>
<p className="aviso info">Rascunho: este texto ainda vai ser revisado por um advogado antes do lançamento.</p>
<p><strong>1. Quem somos.</strong> A Lupa de contratos é um projeto independente, em fase de teste, feito em Guarulhos (SP). O contato é pela página <Link to="/contato/">Contato</Link>. Ao usar a Lupa, você concorda com estes Termos e com a Política de Privacidade.</p>
<p><strong>2. O que a Lupa faz.</strong> A Lupa usa inteligência artificial para ler um contrato que você envia e apontar, em linguagem simples, cláusulas que merecem atenção. É uma ferramenta de leitura e apoio.</p>
<p><strong>3. O que a Lupa não faz.</strong> A Lupa não é escritório de advocacia, não presta consultoria jurídica e não substitui um advogado. A análise é feita por IA, pode conter erros e pode deixar de apontar cláusulas importantes. Em contratos de valor alto ou em caso de dúvida, procure um advogado.</p>
<p><strong>4. Sua responsabilidade.</strong> Você só envia contratos que tem o direito de compartilhar. Você decide o que fazer com a análise, inclusive assinar ou não o contrato.</p>
<p><strong>5. Contas.</strong> Para usar a Lupa, você cria uma conta com e-mail e senha ou entra com uma conta Google. A análise gratuita é liberada depois de confirmar o e-mail. Cada pessoa tem direito a uma análise gratuita. Você pode excluir a conta quando quiser, em Minha conta. Criar contas para burlar esse limite pode levar ao bloqueio do acesso.</p>
<p><strong>6. Planos e pagamento.</strong> A análise gratuita mostra os principais pontos encontrados. As análises completas são pagas por unidade, em pacote ou pelo plano mensal, pelos valores mostrados antes da compra. Os pagamentos são processados pelo Stripe. As análises compradas não vencem. O plano mensal é cobrado todo mês no cartão até você cancelar, o que pode ser feito a qualquer momento em Minha conta, sem multa; as análises que já estão no saldo continuam valendo. Se uma análise falhar, ela não é cobrada.</p>
<p><strong>7. Arrependimento e reembolso.</strong> Você pode desistir de uma compra em até 7 dias pela página <Link to="/contato/">Contato</Link>, com devolução do valor, conforme o Código de Defesa do Consumidor.</p>
<p><strong>8. Uso proibido.</strong> Não é permitido usar a Lupa para fins ilegais, tentar invadir ou sobrecarregar o serviço, ou revender as análises como serviço jurídico.</p>
<p><strong>9. Limite de responsabilidade.</strong> A Lupa não responde por decisões tomadas com base na análise nem por cláusulas que a IA não apontou, nos limites permitidos pela lei.</p>
<p><strong>10. Mudanças.</strong> Podemos atualizar estes Termos. Mudanças importantes serão avisadas no site ou por e-mail com antecedência.</p>
<p><strong>11. Lei e foro.</strong> Estes Termos seguem as leis do Brasil. Para quem usa a Lupa como consumidor, o foro é o do seu domicílio.</p>
<p>Última atualização: 9 de dezembro de 2026.</p>
    </main>
  );
}

export function Privacidade() {
  useTitulo("Política de Privacidade");
  return (
    <main className="wrap texto-longo legal">
<h1>Política de Privacidade</h1>
<p className="aviso info">Rascunho: este texto ainda vai ser revisado por um advogado antes do lançamento.</p>
<p><strong>1. Quem cuida dos seus dados.</strong> O responsável pela Lupa de contratos, projeto independente feito em Guarulhos (SP), é o controlador dos dados tratados aqui. Para qualquer assunto de privacidade, mande uma mensagem pela página <Link to="/contato/">Contato</Link> com o assunto Privacidade.</p>
<p><strong>2. Que dados tratamos e por quê.</strong></p>
<div className="tabela"><table><thead><tr><th>Dado</th><th>Para quê</th><th>Por quanto tempo</th></tr></thead><tbody><tr><td>Nome e e-mail (do cadastro ou da conta Google)</td><td>Criar sua conta, confirmar o e-mail e controlar sua análise grátis e seus créditos</td><td>Enquanto a conta existir</td></tr><tr><td>Senha</td><td>Entrar na conta. Guardamos só uma versão embaralhada (hash), nunca a senha em si</td><td>Enquanto a conta existir</td></tr><tr><td>Texto do contrato enviado</td><td>Fazer a análise que você pediu</td><td>Não guardamos: é apagado assim que a análise termina</td></tr><tr><td>Registros de acesso (data, hora, IP)</td><td>Segurança e obrigação do Marco Civil da Internet</td><td>6 meses</td></tr><tr><td>Compras e assinatura (o que foi comprado, valor, data e o número do pagamento no Stripe)</td><td>Liberar as análises, mostrar seu histórico e cumprir obrigações fiscais</td><td>Pelo prazo exigido em lei. Se você excluir a conta, o registro fica sem ligação com você. O cartão fica com o Stripe, não conosco</td></tr><tr><td>Planos em que você clicou antes do pagamento abrir</td><td>Saber quem quer comprar e avisar quando o pagamento abrir</td><td>Enquanto a conta existir</td></tr><tr><td>Mensagens do formulário de contato (e-mail para resposta, assunto e texto)</td><td>Responder você</td><td>1 ano</td></tr></tbody></table></div>
<p><strong>3. Contratos com dados de outras pessoas.</strong> Os contratos costumam ter dados de terceiros, como a outra parte. Usamos esses dados só para a análise que você pediu e não os guardamos. Se possível, apague CPFs e endereços antes de enviar; a análise funciona do mesmo jeito.</p>
<p><strong>4. Com quem compartilhamos.</strong> Com o provedor de IA que faz a análise (e o serviço intermediário que dá acesso a ele, quando houver), o provedor de hospedagem (Cloudflare), o serviço que envia os e-mails de confirmação e de nova senha (Resend) e o processador de pagamento (Stripe), só no necessário para o serviço funcionar. Não vendemos seus dados e não os usamos para treinar IA.</p>
<p><strong>5. Envio para fora do Brasil.</strong> O provedor de IA pode processar o contrato em servidores fora do Brasil. Esse envio segue um dos mecanismos da LGPD para transferência internacional, como as cláusulas-padrão aprovadas pela ANPD.</p>
<p><strong>6. Segurança.</strong> O envio é criptografado, o texto não é salvo e o acesso aos sistemas é restrito. Se houver um incidente que possa trazer risco a você, avisaremos você e a ANPD nos prazos da lei.</p>
<p><strong>7. Seus direitos.</strong> Você pode pedir a qualquer momento: confirmação de que tratamos seus dados, acesso, correção, apagamento, portabilidade, informação sobre com quem compartilhamos e revogação do consentimento, quando ele for a base. Responderemos pelo [E-MAIL DE PRIVACIDADE] em até 15 dias.</p>
<p><strong>8. Excluir a conta.</strong> Você mesmo pode excluir a conta em Minha conta, a qualquer momento. Ao excluir, cancelamos a assinatura, se houver, e apagamos seus dados de conta.</p>
<p><strong>9. Cookies.</strong> Usamos só os cookies necessários para manter você conectado. Se um dia usarmos cookies de análise ou publicidade, pediremos sua permissão antes.</p>
<p><strong>10. Menores de idade.</strong> A Lupa é feita para empresas e adultos. Não coletamos dados de menores de 18 anos de propósito.</p>
<p><strong>11. Mudanças.</strong> Mudanças importantes nesta política serão avisadas no site ou por e-mail.</p>
<p>Última atualização: 9 de dezembro de 2026.</p>
    </main>
  );
}

export function NaoEncontrada() {
  useTitulo("Página não encontrada");
  return (
    <main className="pagina-form">
      <div className="caixa">
        <div><h1>Página não encontrada</h1><p className="sub">O endereço pode estar errado ou a página mudou de lugar.</p></div>
        <Link className="btn destaque grande cheio" to="/">Ir para o início</Link>
        <Link className="btn contorno cheio" to="/app/">Analisar um contrato</Link>
      </div>
    </main>
  );
}
