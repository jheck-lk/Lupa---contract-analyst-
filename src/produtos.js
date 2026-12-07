// Preços num lugar só. Valores PROVISÓRIOS: confirme com os testes com clientes antes de lançar.
export const PRODUTOS = {
  avulsa: { tipo: "compra", nome: "1 análise completa", creditos: 1, centavos: 1490 },
  pacote: { tipo: "compra", nome: "Pacote com 5 análises", creditos: 5, centavos: 4990 },
  mensal: { tipo: "assinatura", nome: "Plano mensal", creditos: 10, centavos: 3990 } // 10 análises por mês
};

export const paraOFront = () =>
  Object.fromEntries(Object.entries(PRODUTOS).map(([id, p]) => [id, { ...p }]));
