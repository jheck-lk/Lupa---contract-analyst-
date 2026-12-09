// Guias para o Google: cada um responde uma dúvida que quem tem um negócio pequeno pesquisa
// antes de assinar um contrato. O mesmo HTML é usado pelo React e pela versão pronta que
// scripts/prerender.mjs grava para cada guia (assim o Google lê o texto sem rodar JavaScript).
// Links internos são <a href="/...">; a página do guia os transforma em navegação do React.

const AVISO = `<p class="aviso-guia">Este guia é informação geral, não consultoria jurídica. Cada contrato tem detalhes próprios. Em contrato de valor alto, ou se a outra parte não aceitar negociar, fale com um advogado.</p>`;

const CHAMADA = `<div class="chamada-guia">
<h2>Quer saber se o seu contrato tem isso?</h2>
<p>Cole o texto na Lupa. Ela marca as cláusulas que podem te prejudicar, explica cada uma em português simples e diz o que pedir para mudar. A primeira análise é grátis.</p>
<p><a class="btn destaque grande" href="/app/">Analisar meu contrato grátis</a></p>
</div>`;

export const GUIAS = [
  {
    slug: "multa-por-cancelar-contrato",
    titulo: "Multa por cancelar contrato: quando ela é exagerada",
    descricao: "Como saber se a multa de rescisão do seu contrato é alta demais, o que a lei diz sobre isso e o que pedir para mudar antes de assinar.",
    resumo: "Como saber se a multa de rescisão é alta demais e o que pedir no lugar.",
    corpo: `
<p class="abre">A multa por cancelar é a cláusula que mais pega quem tem um negócio pequeno. Ela passa despercebida na assinatura e só aparece quando você precisa sair do contrato.</p>

<h2>Como ela costuma aparecer</h2>
<p>Quase sempre com um destes formatos:</p>
<ul>
<li>"Em caso de rescisão antecipada, o CONTRATANTE pagará multa de 50% do valor total do contrato."</li>
<li>"A rescisão antes do prazo implica o pagamento das mensalidades restantes."</li>
<li>"Multa equivalente a 3 mensalidades", sem dizer se diminui com o tempo.</li>
</ul>
<p>O problema não é existir multa. É ela ser grande demais, não diminuir com o tempo ou valer só para um dos lados.</p>

<h2>O que a lei diz</h2>
<p>O Código Civil chama essa multa de cláusula penal. Dois artigos ajudam você:</p>
<ul>
<li><strong>Artigo 412:</strong> a multa não pode passar do valor da obrigação principal.</li>
<li><strong>Artigo 413:</strong> o juiz deve reduzir a multa se ela for exagerada ou se parte do contrato já foi cumprida.</li>
</ul>
<p>Ou seja, se você já cumpriu 10 dos 12 meses, uma multa calculada sobre o contrato inteiro tende a ser reduzida na Justiça. Mas ir à Justiça custa tempo e dinheiro. É bem mais barato resolver antes de assinar.</p>

<h2>Sinais de que a multa está alta demais</h2>
<ul>
<li>É calculada sobre o valor total do contrato, e não sobre o que falta.</li>
<li>Não diminui conforme os meses passam.</li>
<li>Só você paga multa. Se a outra parte cancelar, não acontece nada.</li>
<li>Vale até quando quem descumpriu o contrato foi a outra parte.</li>
</ul>

<h2>O que pedir para mudar</h2>
<ul>
<li>Multa proporcional ao tempo que falta. Por exemplo: "multa de 20% sobre as mensalidades restantes".</li>
<li>Multa igual para os dois lados.</li>
<li>Saída sem multa se a outra parte não cumprir o que prometeu.</li>
<li>Um período de teste no começo, de 30 a 90 dias, em que dá para sair sem multa.</li>
</ul>
<p>Pedir isso é normal. Quem oferece o contrato espera alguma negociação, e uma multa proporcional costuma ser aceita sem muita conversa.</p>`
  },
  {
    slug: "renovacao-automatica-de-contrato",
    titulo: "Renovação automática de contrato: vale? Como não ficar preso",
    descricao: "A renovação automática é permitida, mas o prazo de aviso para cancelar pode prender você por mais um ano. Veja o que conferir e o que pedir.",
    resumo: "O prazo de aviso escondido que prende você por mais um ano.",
    corpo: `
<p class="abre">Renovação automática quer dizer que, se ninguém avisar nada, o contrato continua por mais um período. Em geral ela é permitida. O que costuma prejudicar é o detalhe que vem junto.</p>

<h2>Onde está a armadilha</h2>
<p>Veja este exemplo comum:</p>
<ul>
<li>"O contrato será renovado automaticamente por iguais períodos de 12 meses, salvo manifestação contrária por escrito com antecedência mínima de 90 dias."</li>
</ul>
<p>Na prática, se você esquecer de avisar com 3 meses de antecedência, fica preso por mais um ano. E se quiser sair no meio desse novo ano, entra a multa de cancelamento.</p>

<h2>O que conferir</h2>
<ul>
<li><strong>Prazo do aviso:</strong> 30 dias é razoável. 60, 90 ou 120 dias é muito.</li>
<li><strong>Forma do aviso:</strong> exige carta registrada? Aceita e-mail? Para qual endereço?</li>
<li><strong>Período renovado:</strong> renova por 12 meses ou passa a valer por prazo indeterminado?</li>
<li><strong>Preço na renovação:</strong> o contrato permite subir o preço quando renova? Com qual índice?</li>
<li><strong>Multa no período renovado:</strong> a multa de cancelamento continua valendo depois da renovação?</li>
</ul>

<h2>E a lei?</h2>
<p>Entre empresas, inclusive MEI contratando para o próprio negócio, a renovação automática combinada por escrito costuma ser válida. Quando a relação é de consumo, o Código de Defesa do Consumidor protege mais contra cláusulas que deixam o cliente em desvantagem exagerada. Em alguns casos o pequeno negócio também é tratado como consumidor, mas isso depende de cada situação. Não conte com isso: negocie antes.</p>

<h2>O que pedir para mudar</h2>
<ul>
<li>Aviso de 30 dias, aceito por e-mail.</li>
<li>Renovar por prazo indeterminado, podendo cancelar a qualquer momento com 30 dias de aviso e sem multa.</li>
<li>Que a outra parte avise você, por e-mail, uns 60 dias antes de renovar.</li>
<li>Reajuste na renovação limitado a um índice oficial, como o IPCA.</li>
</ul>
<p>Depois de assinar, anote na agenda a data limite para avisar. É a forma mais simples de não ser pego de surpresa.</p>`
  },
  {
    slug: "foro-do-contrato-em-outra-cidade",
    titulo: "Foro em outra cidade no contrato: o que significa e o que fazer",
    descricao: "A cláusula de foro diz em que cidade um processo vai correr. Entenda por que um foro longe de você é ruim, o que a lei mudou em 2024 e o que pedir.",
    resumo: "Por que um processo longe de você é ruim e o que a lei mudou em 2024.",
    corpo: `
<p class="abre">Quase todo contrato termina com uma frase assim: "Fica eleito o foro da comarca de São Paulo/SP para dirimir quaisquer dúvidas". Parece só uma formalidade, mas decide onde um processo vai correr.</p>

<h2>Por que isso importa</h2>
<p>Se você mora em Recife e o foro é em São Paulo, qualquer briga sobre o contrato vai ser resolvida lá. Isso quer dizer advogado de outra cidade, viagem para audiência e mais custo. Muita gente desiste de cobrar o que tem direito só por isso. Às vezes é exatamente o que a outra parte quer.</p>

<h2>O que a lei diz</h2>
<p>O Código de Processo Civil permite escolher o foro no contrato (artigo 63). Desde 2024, com a Lei 14.879, essa escolha precisa ter ligação com o domicílio ou a residência de uma das partes, ou com o lugar onde o contrato é cumprido. Um foro escolhido sem nenhuma ligação com o negócio pode ser considerado abusivo, e o juiz pode recusar.</p>
<p>Mas o foro na cidade da empresa que fez o contrato tem ligação, então continua válido. E é esse o caso mais comum.</p>

<h2>Sinais de alerta</h2>
<ul>
<li>Foro na cidade da outra parte, longe de você.</li>
<li>Foro em uma cidade que não tem nada a ver com nenhum dos dois.</li>
<li>Cláusula dizendo que só a outra parte pode escolher onde processar.</li>
</ul>

<h2>O que pedir para mudar</h2>
<ul>
<li>Foro na sua cidade.</li>
<li>Ou foro na cidade de quem for processado, o que é justo para os dois lados.</li>
<li>Uma tentativa de acordo antes de ir à Justiça, por conversa ou mediação.</li>
</ul>
<p>Esse costuma ser um dos pedidos mais fáceis de conseguir, porque para muitas empresas tanto faz.</p>`
  },
  {
    slug: "reajuste-de-contrato-igpm-ipca",
    titulo: "Reajuste de contrato: IGP-M, IPCA e o que conferir",
    descricao: "Entenda a cláusula de reajuste: qual índice é melhor para você, de quanto em quanto tempo o preço pode subir e o que pedir quando o reajuste não tem limite.",
    resumo: "Qual índice é melhor para você e quando o preço pode subir.",
    corpo: `
<p class="abre">A cláusula de reajuste diz quando e quanto o preço do contrato pode subir. Ela parece técnica, mas é ela que define quanto você vai pagar daqui a um ou dois anos.</p>

<h2>Os índices mais comuns</h2>
<ul>
<li><strong>IPCA:</strong> é a inflação oficial do país. Costuma ser o mais estável.</li>
<li><strong>IGP-M:</strong> é muito usado em aluguel. Pode subir bem mais que o IPCA em alguns anos, como aconteceu em 2020 e 2021, quando passou de 20% em 12 meses.</li>
<li><strong>INPC</strong> e outros: aparecem menos, mas seguem a mesma lógica.</li>
</ul>
<p>Nenhum índice é sempre o melhor. Mas, para quem paga, um índice estável costuma dar menos susto.</p>

<h2>O que a lei diz</h2>
<p>A Lei 10.192, de 2001, diz que o reajuste por índice só pode acontecer uma vez por ano. Uma cláusula prevendo reajuste com prazo menor que um ano não vale.</p>

<h2>Sinais de alerta</h2>
<ul>
<li>"Os valores poderão ser reajustados a critério da CONTRATADA." Isso quer dizer sem índice e sem limite.</li>
<li>Reajuste "pelo maior entre IGP-M e IPCA".</li>
<li>Índice mais um percentual extra, como "IGP-M + 5%".</li>
<li>Reajuste a cada 6 meses ou sem data definida.</li>
<li>Possibilidade de "atualizar a tabela de preços" sem avisar antes.</li>
</ul>

<h2>O que pedir para mudar</h2>
<ul>
<li>Reajuste anual pelo IPCA.</li>
<li>Um teto, como "limitado a 10% ao ano".</li>
<li>Aviso por escrito 30 dias antes de o novo preço começar a valer.</li>
<li>Direito de cancelar sem multa se você não concordar com o reajuste.</li>
</ul>`
  },
  {
    slug: "contrato-de-aluguel-comercial",
    titulo: "Contrato de aluguel comercial: 6 cláusulas para ler com calma",
    descricao: "Antes de alugar um ponto para o seu negócio, confira multa, garantia, reformas, despesas do condomínio, reajuste e direito de renovar. Veja o que a Lei do Inquilinato diz.",
    resumo: "Multa, garantia, reformas e o direito de renovar o ponto.",
    corpo: `
<p class="abre">Alugar um ponto é um dos contratos mais caros que um negócio pequeno assina. A Lei do Inquilinato (Lei 8.245, de 1991) protege o inquilino em vários pontos, mas o contrato pode deixar você em desvantagem em outros.</p>

<h2>1. Multa por sair antes</h2>
<p>A lei diz que a multa paga pelo inquilino que devolve o imóvel antes do prazo deve ser proporcional ao tempo que falta (artigo 4). Se o contrato fala em "3 aluguéis de multa", ela deve diminuir conforme o tempo passa. Confira se está escrito assim.</p>

<h2>2. Garantia</h2>
<p>O dono pode pedir caução, fiador, seguro-fiança ou cessão de cotas de fundo de investimento. Mas só pode pedir <strong>uma</strong> delas no mesmo contrato (artigo 37). Se pedir fiador e caução ao mesmo tempo, isso não vale.</p>

<h2>3. Reformas e melhorias</h2>
<p>Muitos contratos dizem que tudo o que você fizer no imóvel fica para o dono, sem indenização. Essa renúncia costuma ser aceita pela Justiça. Então, se vai gastar com reforma, combine por escrito antes o que vai ser descontado do aluguel ou indenizado.</p>

<h2>4. Despesas do condomínio</h2>
<p>As despesas extraordinárias do condomínio, como obras na estrutura do prédio, pintura da fachada e fundo de reserva, são do dono do imóvel (artigo 22). Desconfie de cláusulas que jogam "todas as despesas" para você.</p>

<h2>5. Reajuste</h2>
<p>Confira o índice e a frequência. Em aluguel, o IGP-M é muito comum e pode subir bem mais que a inflação oficial. Pedir o IPCA é razoável. Veja também o nosso <a href="/guias/reajuste-de-contrato-igpm-ipca/">guia sobre reajuste</a>.</p>

<h2>6. Direito de renovar o ponto</h2>
<p>Para quem depende do ponto, este é o mais importante. A lei garante o direito de renovar o contrato na Justiça (a ação renovatória) se, entre outras condições, o contrato for escrito, tiver prazo determinado de pelo menos 5 anos (somando contratos seguidos) e você estiver no mesmo ramo há pelo menos 3 anos (artigo 51).</p>
<p>Um contrato de 12 meses renovado de boca não garante isso. Se o ponto é importante para o seu negócio, peça um contrato escrito de 5 anos.</p>

<h2>O que pedir para mudar</h2>
<ul>
<li>Multa proporcional ao tempo que falta, escrita de forma clara.</li>
<li>Uma garantia só.</li>
<li>Reforma combinada por escrito, com abatimento no aluguel.</li>
<li>Reajuste anual pelo IPCA.</li>
<li>Prazo de 5 anos, se o ponto for importante.</li>
</ul>`
  },
  {
    slug: "clausula-de-exclusividade-e-nao-concorrencia",
    titulo: "Cláusula de exclusividade e de não concorrência: até onde vai",
    descricao: "Cláusulas que proíbem você de trabalhar com outros clientes ou com concorrentes podem travar o seu negócio. Veja quando elas são razoáveis e o que pedir.",
    resumo: "Quando proibir você de atender outros clientes passa do ponto.",
    corpo: `
<p class="abre">Exclusividade e não concorrência são cláusulas que limitam com quem você pode trabalhar. Para quem presta serviço ou revende, elas podem travar o negócio sem você perceber.</p>

<h2>Como elas aparecem</h2>
<ul>
<li>"O CONTRATADO não poderá prestar serviços a empresas do mesmo segmento durante a vigência do contrato e por 24 meses após o seu término."</li>
<li>"O REVENDEDOR compromete-se a comercializar exclusivamente os produtos da FORNECEDORA."</li>
<li>"É vedado ao CONTRATADO contratar ou atender clientes da CONTRATANTE."</li>
</ul>

<h2>Quando é razoável</h2>
<p>Uma restrição desse tipo costuma ser aceita quando é limitada em três coisas:</p>
<ul>
<li><strong>Tempo:</strong> durante o contrato, ou por pouco tempo depois dele.</li>
<li><strong>Lugar:</strong> uma cidade ou região, não o país inteiro.</li>
<li><strong>Atividade:</strong> o mesmo tipo de serviço ou produto, não "qualquer atividade".</li>
</ul>
<p>Também é mais justo quando existe algo em troca, como um valor mínimo garantido por mês, um preço melhor ou território exclusivo para você.</p>

<h2>Sinais de alerta</h2>
<ul>
<li>Proibição sem prazo, ou por anos depois do fim do contrato.</li>
<li>"Mesmo segmento" sem dizer qual é o segmento.</li>
<li>Exclusividade só para você, enquanto a outra parte pode trabalhar com quem quiser.</li>
<li>Multa alta por descumprimento.</li>
<li>Nada em troca da exclusividade.</li>
</ul>

<h2>O que pedir para mudar</h2>
<ul>
<li>Restrição só durante o contrato, ou por no máximo 6 meses depois.</li>
<li>Descrever exatamente qual atividade e qual região ficam proibidas.</li>
<li>Uma contrapartida: valor mínimo mensal, desconto ou exclusividade para você também.</li>
<li>Poder atender os clientes que você já tinha antes do contrato.</li>
</ul>`
  },
  {
    slug: "contrato-de-prestacao-de-servico-o-que-conferir",
    titulo: "Contrato de prestação de serviço: o que conferir antes de assinar",
    descricao: "Lista prática para quem presta serviço e recebeu um contrato do cliente: escopo, pagamento, atraso, mudanças no trabalho, direitos sobre o que você criou e cancelamento.",
    resumo: "Lista prática para quem presta serviço e recebeu o contrato do cliente.",
    corpo: `
<p class="abre">Quando o cliente manda o contrato, ele foi escrito para proteger o cliente. Isso não é má-fé, é normal. Mas vale conferir se os seus interesses também estão lá.</p>

<h2>1. O que exatamente você vai entregar</h2>
<p>O escopo deve dizer o que está incluído, quantas revisões ou visitas, e o prazo de cada entrega. Escopo vago, como "serviços de marketing digital", abre espaço para pedirem sempre mais pelo mesmo preço.</p>

<h2>2. Quando e como você recebe</h2>
<ul>
<li>A data de pagamento está clara?</li>
<li>O pagamento depende de "aprovação" do cliente sem prazo para aprovar?</li>
<li>Se o cliente atrasar, existe multa e juros para ele? Muitos contratos só preveem multa para quem presta o serviço.</li>
</ul>

<h2>3. Mudanças no meio do caminho</h2>
<p>Confira o que acontece se o cliente pedir algo fora do combinado. O ideal é que pedidos extras sejam orçados e cobrados à parte.</p>

<h2>4. De quem é o que você criou</h2>
<p>Em trabalhos como design, texto, fotos e programas, veja se o contrato passa todos os direitos para o cliente. Se passa, confira se é só depois do pagamento total e se você pode mostrar o trabalho no seu portfólio.</p>

<h2>5. Responsabilidade</h2>
<p>Cuidado com cláusulas que fazem você responder por "quaisquer danos, diretos ou indiretos" sem limite. Veja o <a href="/guias/clausula-de-responsabilidade-e-indenizacao/">guia sobre responsabilidade</a>.</p>

<h2>6. Cancelamento</h2>
<p>Veja quanto tempo de aviso cada lado precisa dar, se existe multa e o que acontece com o trabalho já feito. Se o cliente cancelar no meio, o que você já fez deve ser pago. Veja também o <a href="/guias/multa-por-cancelar-contrato/">guia sobre multa por cancelar</a>.</p>

<h2>O que pedir para mudar</h2>
<ul>
<li>Escopo detalhado, com número de revisões.</li>
<li>Multa e juros também para o cliente que atrasa o pagamento.</li>
<li>Extras orçados à parte.</li>
<li>Direitos passados só após o pagamento total, com permissão para usar no portfólio.</li>
<li>Pagamento do trabalho já feito se o cliente cancelar.</li>
</ul>`
  },
  {
    slug: "clausula-de-responsabilidade-e-indenizacao",
    titulo: "Cláusula de responsabilidade e indenização: cuidado com o \"sem limite\"",
    descricao: "Cláusulas que fazem você responder por quaisquer danos, diretos e indiretos, podem custar mais que o contrato inteiro. Entenda e veja o que pedir.",
    resumo: "Quando um erro pequeno pode custar mais que o contrato inteiro.",
    corpo: `
<p class="abre">A cláusula de responsabilidade diz quem paga se algo der errado. Em muitos contratos ela só pesa para um lado e não tem limite de valor.</p>

<h2>Como ela aparece</h2>
<ul>
<li>"O CONTRATADO responderá integralmente por quaisquer danos, diretos ou indiretos, causados à CONTRATANTE ou a terceiros, inclusive lucros cessantes."</li>
<li>"O CONTRATADO indenizará a CONTRATANTE por toda e qualquer reclamação, multa ou condenação relacionada ao objeto deste contrato."</li>
</ul>

<h2>Por que é perigosa</h2>
<p>"Danos indiretos" e "lucros cessantes" incluem o dinheiro que a outra parte diz que deixou de ganhar. Um erro pequeno, num serviço de R$ 1.000, pode virar um pedido de indenização de dezenas de milhares. E "toda e qualquer reclamação" pode incluir problemas que nem foram culpa sua.</p>

<h2>Sinais de alerta</h2>
<ul>
<li>Sem um valor máximo de indenização.</li>
<li>Inclui danos indiretos e lucros cessantes.</li>
<li>Você responde mesmo sem ter culpa.</li>
<li>Só você responde. A outra parte não tem nenhuma responsabilidade.</li>
</ul>

<h2>O que pedir para mudar</h2>
<ul>
<li>Um teto, como "limitada ao valor recebido nos últimos 12 meses" ou "ao valor total do contrato".</li>
<li>Excluir danos indiretos e lucros cessantes.</li>
<li>Responder só por danos causados por culpa sua, comprovada.</li>
<li>Responsabilidade igual para os dois lados.</li>
</ul>
<p>Limitar a responsabilidade é prática comum entre empresas, inclusive as grandes. Pedir isso não é falta de confiança, é dizer quanto risco cabe no preço.</p>`
  },
  {
    slug: "contrato-de-maquininha-de-cartao",
    titulo: "Contrato de maquininha de cartão: taxas e cláusulas para conferir",
    descricao: "Taxa que muda sem aviso, aluguel do aparelho, multa por devolver e antecipação automática. Veja o que conferir no contrato da maquininha antes de aceitar.",
    resumo: "Taxa que muda sozinha, aluguel do aparelho e antecipação que você não pediu.",
    corpo: `
<p class="abre">Quase ninguém lê o contrato da maquininha. Ele vem num aceite no aplicativo ou num papel entregue junto com o aparelho, e é ali que estão as regras de quanto você perde em cada venda.</p>

<h2>As cláusulas que mais pesam</h2>
<ul>
<li><strong>Taxa promocional por tempo limitado.</strong> A taxa baixa vale por alguns meses e depois sobe sozinha, às vezes sem um aviso claro.</li>
<li><strong>Mudança de taxa por aviso no aplicativo.</strong> "As taxas podem ser alteradas mediante comunicação prévia" pode significar uma notificação que ninguém vê.</li>
<li><strong>Antecipação automática.</strong> Você recebe as vendas no cartão de crédito em um dia, mas paga uma taxa extra por isso, todo mês, sem ter escolhido.</li>
<li><strong>Aluguel do aparelho.</strong> Uma mensalidade que continua mesmo nos meses em que você quase não vende.</li>
<li><strong>Multa por cancelar ou por não devolver o aparelho.</strong> Às vezes com prazo curto para devolver.</li>
<li><strong>Retenção de valores.</strong> A empresa pode segurar seus recebimentos se achar alguma venda suspeita, sem prazo para liberar.</li>
</ul>

<h2>Como comparar de verdade</h2>
<p>Não olhe só a taxa do débito. Some o que você paga em um mês normal: taxa do débito, do crédito à vista, do parcelado, da antecipação e o aluguel. Faça a conta com as suas vendas reais. Uma taxa de crédito um pouco maior sem antecipação automática pode sair mais barata.</p>

<h2>O que pedir ou conferir</h2>
<ul>
<li>As taxas por escrito, com quanto tempo valem e qual será a taxa depois da promoção.</li>
<li>Aviso de mudança de taxa por e-mail, com antecedência de pelo menos 30 dias e direito de cancelar sem multa.</li>
<li>Antecipação só quando você pedir.</li>
<li>Prazo máximo para liberar valores retidos e o motivo por escrito.</li>
<li>Como devolver o aparelho e em quanto tempo, se cancelar.</li>
</ul>
<p>Se a empresa não quiser mudar o contrato, pelo menos guarde um print das taxas do dia em que você contratou. Ajuda muito se precisar reclamar depois.</p>`
  },
  {
    slug: "contrato-com-agencia-de-marketing",
    titulo: "Contrato com agência de marketing: fidelidade, metas e quem é dono do quê",
    descricao: "Antes de fechar com agência ou social media, confira a fidelidade, o que é entregue por mês, a verba de anúncio e quem fica com o perfil, as artes e as contas.",
    resumo: "Fidelidade, entregas vagas e quem fica com o perfil e as artes no fim.",
    corpo: `
<p class="abre">Contrato de agência de marketing ou de social media costuma ter fidelidade longa e entregas descritas de um jeito vago. Quando o resultado não vem, sair fica caro.</p>

<h2>O que costuma dar problema</h2>
<ul>
<li><strong>Fidelidade de 6 ou 12 meses com multa alta.</strong> Você descobre em dois meses que não está funcionando, mas tem que pagar até o fim.</li>
<li><strong>Entrega vaga.</strong> "Gestão de redes sociais" sem dizer quantos posts, quantos vídeos, quantas revisões e em quanto tempo.</li>
<li><strong>Verba de anúncio misturada com o pagamento da agência.</strong> Fica difícil saber quanto foi para anúncio e quanto ficou com eles.</li>
<li><strong>Contas no nome da agência.</strong> O perfil, a conta de anúncios, o domínio ou o site ficam com eles. Se você sair, perde tudo.</li>
<li><strong>Artes e textos que não são seus.</strong> O contrato não diz que você pode continuar usando o que foi feito depois de cancelar.</li>
</ul>

<h2>O que pedir para mudar</h2>
<ul>
<li>Um período de teste de 30 a 90 dias sem multa, ou multa proporcional ao tempo que falta.</li>
<li>Lista do que é entregue por mês, com números: posts, vídeos, relatórios, reuniões.</li>
<li>Verba de anúncio paga direto na plataforma, no seu cartão, separada do valor da agência.</li>
<li>Perfil, conta de anúncios, domínio e site sempre no seu nome, com a agência como administradora.</li>
<li>Uma frase dizendo que as artes, textos e vídeos pagos passam a ser seus.</li>
<li>Um relatório mensal com o que foi feito e o resultado.</li>
</ul>
<p>Agência séria aceita a maior parte disso sem problema. Se a resposta for "nunca mudamos o contrato", já é uma informação importante.</p>`
  },
  {
    slug: "contrato-com-app-de-delivery",
    titulo: "Contrato com app de delivery: comissão, repasse e mudança de regras",
    descricao: "O que conferir nos termos do aplicativo de entrega antes de cadastrar seu restaurante ou loja: comissão, prazo de repasse, descontos, cancelamentos e mudança de regras.",
    resumo: "Comissão, prazo de repasse, pedidos cancelados e regras que mudam sozinhas.",
    corpo: `
<p class="abre">Os termos de um aplicativo de entrega não são negociados: você aceita ou não entra. Mesmo assim, vale ler antes, porque eles decidem quanto sobra de cada pedido.</p>

<h2>O que conferir</h2>
<ul>
<li><strong>Comissão por pedido.</strong> Quanto é, sobre qual valor (com ou sem a taxa de entrega) e se muda conforme o plano.</li>
<li><strong>Taxa de pagamento online.</strong> Muitas vezes é cobrada à parte da comissão.</li>
<li><strong>Prazo de repasse.</strong> Em quantos dias o dinheiro cai na sua conta, e quanto custa receber antes.</li>
<li><strong>Pedidos cancelados ou com reclamação.</strong> Quem paga quando o cliente diz que o pedido não chegou ou veio errado.</li>
<li><strong>Promoções e cupons.</strong> Se você é obrigado a participar e quem paga o desconto.</li>
<li><strong>Mudança de regras.</strong> Quase sempre o aplicativo pode mudar comissão e regras com um aviso. Veja com quanto tempo de antecedência.</li>
<li><strong>Exclusividade.</strong> Se você fica proibido de vender por outros aplicativos ou pelo seu próprio canal.</li>
</ul>

<h2>Como se proteger</h2>
<ul>
<li>Faça a conta do preço com a comissão e as taxas. Muita gente vende no aplicativo com preço que dá prejuízo.</li>
<li>Guarde uma cópia ou print dos termos e das taxas no dia do cadastro.</li>
<li>Desconfie de vantagem em troca de exclusividade. Ela pode prender você a um canal só.</li>
<li>Confira toda semana o extrato de repasses e conteste descontos que não reconhece.</li>
</ul>
<p>Se as regras mudarem e deixarem de valer a pena, os termos normalmente permitem sair. Ter um canal próprio, como pedidos pelo WhatsApp, deixa você menos dependente.</p>`
  },
  {
    slug: "contrato-com-fornecedor-pedido-minimo",
    titulo: "Contrato com fornecedor: pedido mínimo, prazo de entrega e defeito",
    descricao: "Pedido mínimo, preço que muda, atraso sem multa e produto com defeito. O que conferir no contrato com fornecedor antes de assinar e o que pedir para mudar.",
    resumo: "Pedido mínimo, atraso sem punição e o que fazer com produto com defeito.",
    corpo: `
<p class="abre">No contrato com fornecedor, o risco quase sempre fica com quem compra. Você se compromete a comprar, mas o fornecedor não se compromete a entregar no prazo.</p>

<h2>Cláusulas para olhar com cuidado</h2>
<ul>
<li><strong>Pedido mínimo mensal.</strong> Se você vender menos, ainda tem que comprar, ou paga uma multa.</li>
<li><strong>Preço "conforme tabela vigente".</strong> O fornecedor pode subir o preço quando quiser.</li>
<li><strong>Prazo de entrega "estimado".</strong> Atraso não gera nenhuma consequência para ele.</li>
<li><strong>Prazo curto para reclamar de defeito.</strong> Por exemplo, 48 horas depois da entrega.</li>
<li><strong>Exclusividade.</strong> Você só pode comprar dele, mesmo se outro fizer mais barato.</li>
</ul>

<h2>O que a lei diz sobre defeito</h2>
<p>Entre empresas vale, em geral, o Código Civil. Pelo artigo 445, quem compra tem 30 dias, contados da entrega, para reclamar de defeito escondido em produto (bem móvel). Se o defeito só aparece depois, o prazo conta de quando ele aparece, com limite de 180 dias. Um contrato que dá só 48 horas tenta encurtar isso.</p>

<h2>O que pedir para mudar</h2>
<ul>
<li>Pedido mínimo menor, por trimestre em vez de mês, ou sem multa nos primeiros meses.</li>
<li>Tabela de preços anexa ao contrato e reajuste só uma vez por ano, com índice definido.</li>
<li>Prazo de entrega com desconto ou multa se atrasar.</li>
<li>Prazo razoável para conferir a mercadoria e trocar o que vier com defeito, com o frete por conta do fornecedor.</li>
<li>Sem exclusividade, ou exclusividade só em troca de um preço melhor por escrito.</li>
</ul>`
  },
  {
    slug: "como-cancelar-contrato-por-escrito",
    titulo: "Como cancelar um contrato: aviso por escrito, prazo e prova",
    descricao: "Para cancelar um contrato sem dor de cabeça: leia a cláusula de rescisão, mande o aviso por escrito no prazo certo e guarde a prova. Veja como fazer.",
    resumo: "Ler a cláusula de rescisão, avisar por escrito no prazo e guardar a prova.",
    corpo: `
<p class="abre">Muita gente acha que cancelou um contrato e continua sendo cobrada. Quase sempre o motivo é o mesmo: o aviso não foi dado do jeito ou no prazo que o contrato pede.</p>

<h2>Passo 1: leia a cláusula de rescisão</h2>
<p>Procure por "rescisão", "resilição", "denúncia" ou "cancelamento". Anote três coisas:</p>
<ul>
<li>Com quantos dias de antecedência você precisa avisar.</li>
<li>Como o aviso deve ser feito: por e-mail, por carta, para um endereço específico.</li>
<li>Se existe multa e como ela é calculada.</li>
</ul>
<p>Confira também se o contrato tem <a href="/guias/renovacao-automatica-de-contrato/">renovação automática</a>. Se o prazo de aviso já passou, ele pode ter renovado por mais um período.</p>

<h2>Passo 2: avise por escrito</h2>
<p>Ligação e conversa no balcão são difíceis de provar. Mande por escrito, para o canal que o contrato indica. Um aviso simples basta:</p>
<p><em>"Comunico que não tenho interesse em continuar o contrato nº [número], assinado em [data]. Conforme a cláusula [número], este aviso é feito com [X] dias de antecedência. Peço a confirmação do recebimento e da data de encerramento."</em></p>

<h2>Passo 3: guarde a prova</h2>
<ul>
<li>E-mail: peça confirmação de leitura e guarde a resposta.</li>
<li>Carta: mande com aviso de recebimento (AR) pelos Correios.</li>
<li>Se a outra parte não responder, uma notificação extrajudicial pelo cartório dá mais força.</li>
</ul>

<h2>Se cobrarem multa alta demais</h2>
<p>Se você já cumpriu boa parte do contrato, a multa pode ser reduzida. Veja o guia sobre <a href="/guias/multa-por-cancelar-contrato/">multa por cancelar contrato</a>. Para valores altos, vale conversar com um advogado antes de pagar.</p>`
  }
];

export const htmlDoGuia = g => `<article class="guia"><p class="trilha-guia"><a href="/guias/">Guias</a></p><h1>${g.titulo}</h1>${g.corpo}${CHAMADA}${AVISO}${outrosGuias(g)}</article>`;

function outrosGuias(g) {
  const i = GUIAS.indexOf(g);
  const outros = [1, 2, 3].map(k => GUIAS[(i + k) % GUIAS.length]);
  return `<h2>Leia também</h2><ul class="lista-guias">${outros.map(itemGuia).join("")}</ul>`;
}

const itemGuia = x => `<li><a href="/guias/${x.slug}/"><strong>${x.titulo}</strong><span>${x.resumo}</span></a></li>`;

export const TITULO_LISTA = "Guias para ler contrato antes de assinar";
export const DESCRICAO_LISTA = "Guias curtos, em português simples, sobre as cláusulas que mais prejudicam quem tem um negócio pequeno: multa, renovação automática, reajuste, aluguel, maquininha, agência, delivery, fornecedor e mais.";
export const htmlDaLista = () => `<article class="guia"><h1>${TITULO_LISTA}</h1><p class="abre">As cláusulas que mais pegam quem tem um negócio pequeno, explicadas em português simples, com o que pedir para mudar.</p><ul class="lista-guias">${GUIAS.map(itemGuia).join("")}</ul>${CHAMADA}</article>`;
