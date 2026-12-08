// Ícones próprios da Lupa. Traço fino na cor do texto e um único detalhe amarelo,
// como se a luz da lupa batesse num ponto do desenho. Grade de 24px, traço de 1.75.
// Cores no CSS: .icone (traço) e .icone .luz (detalhe).
const DESENHOS = {
  // colar o contrato: folha com prancheta
  colar: <><path d="M8 4.5H6.5A1.5 1.5 0 0 0 5 6v13.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H16" /><rect x="8" y="3" width="8" height="3.5" rx="1" /><path d="M8.5 11h7M8.5 14.5h7M8.5 18h4" /><rect className="luz" x="8" y="10" width="5" height="2" rx="1" /></>,
  // a Lupa lê: lupa sobre linhas
  ler: <><path d="M3.5 5h9M3.5 9h5M3.5 13h4M3.5 17h5" /><circle cx="15" cy="12" r="5" /><path d="m18.6 15.6 3.4 3.4" /><circle className="luz" cx="15" cy="12" r="2.2" /></>,
  // negociar: dois balões de conversa
  negociar: <><path d="M3.5 5.5A1.5 1.5 0 0 1 5 4h9a1.5 1.5 0 0 1 1.5 1.5V11A1.5 1.5 0 0 1 14 12.5H8l-4.5 3.5z" /><path d="M18 9h1.5A1.5 1.5 0 0 1 21 10.5V20l-3.5-2.5H12a1.5 1.5 0 0 1-1.5-1.5v-1" /><rect className="luz" x="6.5" y="7.4" width="6" height="2" rx="1" /></>,
  // contrato não fica guardado: cadeado
  cadeado: <><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /><circle className="luz" cx="12" cy="15.5" r="1.8" /></>,
  // pagamento: cartão
  cartao: <><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="M3 9.5h18" /><rect className="luz" x="6" y="13.5" width="4.5" height="2" rx="1" /></>,
  // não cobra se falhar: seta voltando
  devolver: <><path d="M4 9.5h11a5 5 0 0 1 0 10H9" /><path d="M7.5 6 4 9.5 7.5 13" /><circle className="luz" cx="9" cy="19.5" r="1.8" /></>,
  // grátis: presente
  gratis: <><rect x="4" y="9.5" width="16" height="11" rx="1.5" /><path d="M3 9.5h18M12 9.5v11" /><path d="M12 9.5C10 5 6.5 5.5 7.2 7.8 7.6 9 12 9.5 12 9.5s4.4-.5 4.8-1.7C17.5 5.5 14 5 12 9.5z" /><rect className="luz" x="11" y="9.5" width="2" height="11" /></>,
  // um contrato: uma folha
  folha: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 12h6M9 15.5h6" /><rect className="luz" x="9" y="17.5" width="3.5" height="2" rx="1" /></>,
  // pacote: folhas empilhadas
  pilha: <><path d="M9 6h9.5v15H9z" /><path d="M5.5 17.5V3h9.5" /><path d="M12 10.5h4M12 14h4" /><rect className="luz" x="12" y="16.5" width="3" height="2" rx="1" /></>,
  // mensal: calendário com o dia marcado
  calendario: <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /><rect className="luz" x="13.5" y="13" width="3.5" height="3.5" rx="1" /></>
};

export function Icone({ nome, className = "" }) {
  return <svg className={"icone " + className} viewBox="0 0 24 24" aria-hidden="true">{DESENHOS[nome]}</svg>;
}

// Marca da Lupa: a lente amarela (a luz) com uma linha vermelha (a cláusula perigosa) e o cabo.
export function Logo({ tamanho = 28 }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="13" cy="13" r="10" fill="#f2c14e" stroke="currentColor" strokeWidth="2.6" />
      <path d="M8 14c1.4-1.6 2.6 1.6 4 0s2.6 1.6 4 0 2.4 1.4 3 .6" fill="none" stroke="#d9473b" strokeWidth="2" strokeLinecap="round" />
      <path d="m20.5 20.5 8 8" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
