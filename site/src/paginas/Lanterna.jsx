import { useEffect, useRef, useState } from "react";

// O contrato do exemplo fica no escuro. A lupa é uma lanterna: por onde passa, o texto acende
// e as cláusulas perigosas brilham. Sozinha, ela visita cada cláusula; com o mouse, segue o
// ponteiro; no celular, um toque leva a luz até o trecho tocado.
const PONTOS = [
  { risco: "alto", titulo: "Aumento de preço quando eles quiserem", texto: "A agência pode subir o valor a qualquer momento, sem limite e sem você concordar.", pedir: "Reajuste só uma vez por ano, pelo IPCA." },
  { risco: "atencao", titulo: "Renovação automática com aviso longo", texto: "Se esquecer de avisar 3 meses antes, você fica preso por mais um ano.", pedir: "Aviso de 30 dias, ou renovar só com a sua confirmação." },
  { risco: "alto", titulo: "Multa pesada para sair", texto: "Saindo no 2º mês, você pagaria metade de 10 meses: cerca de R$ 6.000.", pedir: "Multa de no máximo uma mensalidade." },
  { risco: "atencao", titulo: "Briga na justiça longe de você", texto: "Se der problema, o processo corre em Manaus, o que encarece e dificulta.", pedir: "Foro na sua cidade." }
];

const M = ({ i, children }) => <mark className={PONTOS[i].risco} data-p={i}>{children}</mark>;
const Contrato = ({ className, style }) => (
  <div className={"doc " + className} style={style} aria-hidden={className.includes("aceso") || undefined}>
    <p className="clausula-titulo">Cláusula segunda: do preço</p>
    <p>O valor mensal é de R$ 1.200,00, com vencimento todo dia 5. Os valores <M i={0}>poderão ser reajustados a qualquer tempo, a critério exclusivo da CONTRATADA</M>, mediante simples comunicação.</p>
    <p className="clausula-titulo">Cláusula terceira: do prazo</p>
    <p>O contrato tem prazo de 12 meses e será <M i={1}>renovado automaticamente, salvo aviso com antecedência mínima de 90 dias</M>.</p>
    <p className="clausula-titulo">Cláusula quarta: da rescisão</p>
    <p>Em caso de rescisão antecipada pela CONTRATANTE, será devida <M i={2}>multa de 50% do valor total restante do contrato</M>.</p>
    <p className="clausula-titulo">Cláusula sétima: do foro</p>
    <p>Fica eleito o <M i={3}>foro da comarca de Manaus/AM</M> para dirimir quaisquer dúvidas oriundas deste instrumento.</p>
  </div>
);

const PASSO = 3800;

export default function Lanterna() {
  const palco = useRef(null), apagado = useRef(null);
  const [ativo, setAtivo] = useState(-1);
  const [visitando, setVisitando] = useState(0);
  const estado = useRef({ x: 0, y: 0, alvoX: 0, alvoY: 0, pausaAte: 0, k: 0, ativo: -1, iniciado: false });

  useEffect(() => {
    const el = palco.current, e = estado.current;
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let quadro, relogio, retangulos = [];

    const raio = () => parseFloat(getComputedStyle(el).getPropertyValue("--r")) || 90;
    // Onde está cada cláusula marcada, em relação ao palco.
    function medir() {
      const base = el.getBoundingClientRect();
      retangulos = [...apagado.current.querySelectorAll("mark")].map(m => ({
        i: +m.dataset.p,
        rets: [...m.getClientRects()].map(r => ({ l: r.left - base.left, t: r.top - base.top, r: r.right - base.left, b: r.bottom - base.top }))
      }));
    }
    const centro = i => {
      const rets = retangulos.find(m => m.i === i)?.rets || [];
      const r = rets.reduce((a, b) => (b.r - b.l > a.r - a.l ? b : a), rets[0]);
      return r ? { x: (r.l + r.r) / 2, y: (r.t + r.b) / 2 } : { x: 100, y: 100 };
    };
    function qualNaLuz() {
      const lim = raio() * .5;
      let melhor = -1, menor = Infinity;
      for (const m of retangulos) for (const r of m.rets) {
        const dx = Math.max(r.l - e.x, 0, e.x - r.r), dy = Math.max(r.t - e.y, 0, e.y - r.b), d = Math.hypot(dx, dy);
        if (d < lim && d < menor) { menor = d; melhor = m.i; }
      }
      return melhor;
    }
    function pintar() {
      el.style.setProperty("--x", e.x + "px"); el.style.setProperty("--y", e.y + "px");
      const a = qualNaLuz();
      if (a !== e.ativo) { e.ativo = a; setAtivo(a); }
    }
    function animar() {
      const dx = e.alvoX - e.x, dy = e.alvoY - e.y;
      if (Math.abs(dx) + Math.abs(dy) > .4) {
        const f = calmo ? 1 : .085;
        e.x += dx * f; e.y += dy * f;
        pintar();
      }
      quadro = requestAnimationFrame(animar);
    }
    function ir(i, agora = false) {
      const c = centro(i);
      e.k = i; setVisitando(i);
      e.alvoX = c.x; e.alvoY = c.y;
      if (agora) { e.x = c.x; e.y = c.y; pintar(); }
    }
    function passear() {
      if (Date.now() < e.pausaAte || calmo) return;
      ir((e.k + 1) % PONTOS.length);
    }

    medir();
    ir(0, true);
    quadro = requestAnimationFrame(animar);
    relogio = setInterval(passear, PASSO);
    const aoMudar = () => { medir(); ir(e.k, true); };
    const obs = new ResizeObserver(aoMudar); obs.observe(el);
    document.fonts?.ready.then(aoMudar);

    const ponto = ev => { const b = el.getBoundingClientRect(); return { x: ev.clientX - b.left, y: ev.clientY - b.top }; };
    const mover = ev => {
      if (ev.pointerType !== "mouse") return;
      const p = ponto(ev); e.alvoX = p.x; e.alvoY = p.y; e.pausaAte = Date.now() + 2500;
    };
    const sair = () => { e.pausaAte = Date.now() + 1200; };
    const tocar = ev => {
      const m = ev.target.closest("mark");
      if (m) ir(+m.dataset.p);
      else { const p = ponto(ev); e.alvoX = p.x; e.alvoY = p.y; }
      e.pausaAte = Date.now() + 9000;
    };
    el.addEventListener("pointermove", mover);
    el.addEventListener("pointerleave", sair);
    el.addEventListener("click", tocar);
    e.ir = i => { ir(i); e.pausaAte = Date.now() + 9000; };
    return () => {
      cancelAnimationFrame(quadro); clearInterval(relogio); obs.disconnect();
      el.removeEventListener("pointermove", mover); el.removeEventListener("pointerleave", sair); el.removeEventListener("click", tocar);
    };
  }, []);

  const p = PONTOS[ativo];
  return (
    <div className="lanterna">
      <div className="folha-escura">
        <div className="barra"><span>Contrato de prestação de serviços</span><span><span className="so-toque">Toque num trecho</span><span className="so-mouse">Passe o mouse</span></span></div>
        <div className="palco" ref={palco} aria-label="Contrato de exemplo. Passe o mouse ou toque num trecho para iluminar.">
          <div ref={apagado}><Contrato className="apagado" /></div>
          <Contrato className="aceso" />
          <div className="anel" aria-hidden="true"><span className="cabo" /></div>
        </div>
        <div className="achado-atual" aria-live="polite">
          {p ? (
            <div className="conteudo" key={ativo}>
              <span className={"risco " + p.risco}>{p.risco === "alto" ? "Risco alto" : "Atenção"}</span>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
              <p className="pedir"><b>O que pedir:</b> <em>{p.pedir}</em></p>
            </div>
          ) : <div className="conteudo vazio">Leve a luz até um trecho do contrato.</div>}
        </div>
        <div className="trilha" role="group" aria-label="Ver cada ponto encontrado">
          {PONTOS.map((q, i) => (
            <button key={i} type="button" className={i === visitando ? "atual" : ""} aria-label={`Ponto ${i + 1}: ${q.titulo}`} aria-pressed={i === visitando} onClick={() => estado.current.ir?.(i)}><span /></button>
          ))}
        </div>
      </div>
    </div>
  );
}
