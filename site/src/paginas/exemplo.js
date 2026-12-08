// Contrato inventado e a análise dele, mostrados antes de a pessoa colar o próprio contrato.
export const EXEMPLO = `CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE MARKETING DIGITAL

CONTRATANTE: Padaria Trigo Bom ME. CONTRATADA: Agência Alcance Digital Ltda.

1. A CONTRATADA prestará serviços de gestão de redes sociais, com 12 publicações mensais.

2. O valor mensal é de R$ 1.200,00, com vencimento todo dia 5. Os valores poderão ser reajustados a qualquer tempo, a critério exclusivo da CONTRATADA, mediante simples comunicação.

3. O presente contrato tem prazo de 12 meses e será renovado automaticamente por iguais períodos, salvo manifestação em contrário com antecedência mínima de 90 dias.

4. Em caso de rescisão antecipada pela CONTRATANTE, será devida multa equivalente a 50% do valor total restante do contrato.

5. A CONTRATADA poderá rescindir o presente contrato a qualquer momento, sem ônus.

6. Todo o conteúdo produzido, incluindo artes e textos, permanecerá de propriedade da CONTRATADA.

7. Fica eleito o foro da comarca de Manaus/AM para dirimir quaisquer dúvidas oriundas deste contrato.`;

export const ANALISE_EXEMPLO = {
  nivel: "alto", ocultos: 0,
  resumo: "Contrato bem desequilibrado: você fica preso por muito tempo, paga multa alta para sair e a agência pode aumentar o preço e sair quando quiser.",
  pontos: [
    { trecho: "poderão ser reajustados a qualquer tempo, a critério exclusivo da CONTRATADA", risco: "alto", titulo: "Aumento de preço quando eles quiserem", explicacao: "A agência pode subir o valor a qualquer momento, sem limite e sem você concordar.", pedir: "Reajuste só uma vez por ano, por um índice como o IPCA." },
    { trecho: "multa equivalente a 50% do valor total restante do contrato", risco: "alto", titulo: "Multa pesada para sair", explicacao: "Saindo no 2º mês, você pagaria metade de 10 meses: cerca de R$ 6.000.", pedir: "Multa de no máximo um mês de serviço." },
    { trecho: "A CONTRATADA poderá rescindir o presente contrato a qualquer momento, sem ônus.", risco: "alto", titulo: "Só eles podem sair de graça", explicacao: "A regra de saída vale só para um lado. Você paga multa, eles não.", pedir: "As mesmas regras de saída para os dois lados." },
    { trecho: "renovado automaticamente por iguais períodos, salvo manifestação em contrário com antecedência mínima de 90 dias", risco: "atencao", titulo: "Renovação automática com aviso longo", explicacao: "Se você esquecer de avisar 3 meses antes, fica preso por mais um ano.", pedir: "Aviso de 30 dias, ou renovação só com a sua confirmação." },
    { trecho: "permanecerá de propriedade da CONTRATADA", risco: "atencao", titulo: "As artes não ficam com você", explicacao: "Se trocar de agência, pode perder o direito de usar os posts e artes que pagou.", pedir: "Que o conteúdo pago passe a ser seu." },
    { trecho: "foro da comarca de Manaus/AM", risco: "atencao", titulo: "Briga na justiça longe de você", explicacao: "Se der problema, o processo corre em outra cidade, o que encarece e dificulta.", pedir: "Foro na sua cidade." }
  ]
};
