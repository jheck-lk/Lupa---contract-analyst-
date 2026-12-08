// Preços num lugar só. Mude aqui e o site inteiro (página inicial, preços, cobrança) acompanha.
//
// Como chegamos nesses valores (ainda são um chute: confirme com os primeiros clientes):
//  - Revisar contrato com advogado costuma custar centenas de reais. R$ 19,90 é preço de
//    "nem penso duas vezes" para quem vai assinar um contrato de R$ 1.000 por mês.
//  - Cada análise custa poucos centavos de IA. A taxa do Mercado Pago fica entre ~1% (Pix) e ~5% (cartão).
//  - Pacote e plano mensal saem mais baratos por análise, para quem usa sempre.
//  - No plano mensal, as análises que sobram continuam no saldo.
export const PRODUTOS = {
  avulsa: { tipo: "compra", nome: "1 análise completa", creditos: 1, centavos: 1990 },
  pacote: { tipo: "compra", nome: "Pacote com 5 análises", creditos: 5, centavos: 6990 },
  mensal: { tipo: "assinatura", nome: "Plano mensal", creditos: 5, centavos: 3990 }
};

export const paraOFront = () =>
  Object.fromEntries(Object.entries(PRODUTOS).map(([id, p]) => [id, { ...p }]));
