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
