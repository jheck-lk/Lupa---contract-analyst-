// Ícones próprios da Lupa: traço claro de 2px e uma mancha de luz amarela atrás,
// como se a lanterna estivesse batendo nele. As cores vêm do CSS (.icone .t / .m / .v).
const DESENHOS = {
  multa: '<circle class="m" cx="21" cy="20" r="8"/><path class="t" d="M6 4h11v24H6zM13.5 16h.01M17 16h11M24 12l4 4-4 4"/>',
  balanca: '<circle class="m" cx="9" cy="21" r="7"/><path class="t" d="M16 6v20M10 27h12M4 11l24-5M4 11 1.5 18h7zM28 6l-2.5 7h7z"/>',
  escudo: '<circle class="m" cx="20" cy="20" r="8"/><path class="t" d="M16 3.5 26 7v8c0 7-5 11-10 13.5C11 26 6 22 6 15V7z"/><path class="v" d="m16 9-2.5 5.5h5L16 21"/>',
  renovacao: '<circle class="m" cx="16" cy="17" r="7"/><path class="t" d="M26 16a10 10 0 1 1-3-7.1M26 4v6h-6M16 12v5l3 2"/>',
  foro: '<circle class="m" cx="21" cy="10" r="7"/><path class="t" d="M16 29s-9-8-9-15a9 9 0 0 1 18 0c0 7-9 15-9 15z"/><circle class="t" cx="16" cy="14" r="3"/>',
  reajuste: '<circle class="m" cx="21" cy="10" r="7"/><path class="t" d="M4 24l8-8 5 5 10-10M19 11h8v8M4 28h24"/>',
  colar: '<circle class="m" cx="20" cy="21" r="7"/><path class="t" d="M7 3h12l6 6v20H7zM19 3v6h6M11 15h10M11 19h10M11 23h6"/>',
  ler: '<circle class="m" cx="20" cy="17" r="6"/><path class="t" d="M4 6h14M4 11h10M4 16h8M4 21h7"/><circle class="t" cx="20" cy="17" r="6.5"/><path class="t" d="m25 22 4.5 4.5"/><path class="v" d="M16.5 17.5c1-1 2 1 3 0s2 1 3 0"/>',
  negociar: '<circle class="m" cx="21" cy="19" r="7"/><path class="t" d="M4 5h16v11H10l-6 4zM14 20v1h8l6 4V14h-4M8 10h8"/>',
  cadeado: '<circle class="m" cx="20" cy="21" r="7"/><rect class="t" x="6" y="14" width="20" height="15" rx="3"/><path class="t" d="M10.5 14v-4a5.5 5.5 0 0 1 11 0v4M16 20v4"/>',
  lixeira: '<circle class="m" cx="12" cy="20" r="7"/><path class="t" d="M5 8h22M12 8V5h8v3M8 8l1.5 20h13L24 8M14 13v10M18 13v10"/>',
  pagamento: '<circle class="m" cx="22" cy="21" r="7"/><rect class="t" x="3" y="7" width="24" height="17" rx="3"/><path class="t" d="M3 12h24M7 19h5"/>',
  folha: '<circle class="m" cx="20" cy="20" r="8"/><path class="t" d="M8 4h11l6 6v18H8zM19 4v6h6M12 16h9M12 20h9M12 24h5"/>',
  pilha: '<circle class="m" cx="11" cy="21" r="8"/><path class="t" d="M11 8h13v20H11zM7 24V5h13M15 14h5M15 18h5M15 22h3"/>',
  calendario: '<circle class="m" cx="20" cy="21" r="8"/><rect class="t" x="4" y="7" width="24" height="21" rx="3"/><path class="t" d="M4 13h24M10 4v6M22 4v6M11 20l3 3 6-6"/>'
};

export function Icone({ nome, className = "" }) {
  return <svg className={"icone " + className} viewBox="0 0 32 32" aria-hidden="true" dangerouslySetInnerHTML={{ __html: DESENHOS[nome] }} />;
}

export function Logo({ tamanho = 30 }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="13" cy="13" r="10" fill="#ffd43b" stroke="currentColor" strokeWidth="2.6" />
      <path d="M8 14c1.4-1.6 2.6 1.6 4 0s2.6 1.6 4 0 2.4 1.4 3 .6" fill="none" stroke="#e5484d" strokeWidth="2" strokeLinecap="round" />
      <path d="m20.5 20.5 8 8" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
