// Peças de interface com movimento: toast, modal, tooltip, transição com máscara,
// texto embaralhado e botão magnético. Tudo respeita "reduzir movimento" do aparelho.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

const reduzMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- transição com máscara ----------
// A tela nova se abre num círculo a partir de (x, y): o ponto do clique ou a lupa.
export function transicao(fn, x = innerWidth / 2, y = innerHeight / 3) {
  if (!document.startViewTransition || reduzMovimento()) return fn();
  const t = document.startViewTransition(() => flushSync(fn));
  t.ready.then(() => {
    const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] },
      { duration: 650, easing: "cubic-bezier(.65,0,.25,1)", pseudoElement: "::view-transition-new(root)" }
    );
  }).catch(() => {});
}

// Liga a transição em todos os links internos do site (sem mexer em cada <Link>).
export function useLinksComTransicao(navegar) {
  useEffect(() => {
    function clique(e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.("a[href]");
      if (!a || a.target || a.hasAttribute("download") || !document.startViewTransition || reduzMovimento()) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // só uma âncora na mesma página
      e.preventDefault();
      transicao(() => navegar(url.pathname + url.search + url.hash), e.clientX, e.clientY);
    }
    document.addEventListener("click", clique, true);
    return () => document.removeEventListener("click", clique, true);
  }, [navegar]);
}

// ---------- botão magnético ----------
// Botões com a classe "magnetico" puxam de leve na direção do mouse quando ele chega perto.
export function useMagnetico() {
  useEffect(() => {
    if (!matchMedia("(pointer:fine)").matches || reduzMovimento()) return;
    const ALCANCE = 70;
    function mover(e) {
      for (const el of document.querySelectorAll(".magnetico")) {
        const r = el.getBoundingClientRect();
        const perto = e.clientX > r.left - ALCANCE && e.clientX < r.right + ALCANCE && e.clientY > r.top - ALCANCE && e.clientY < r.bottom + ALCANCE;
        if (!perto) { if (el.style.transform) el.style.transform = ""; continue; }
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${(dx * 0.18).toFixed(1)}px, ${(dy * 0.28).toFixed(1)}px)`;
      }
    }
    const soltar = () => document.querySelectorAll(".magnetico").forEach(el => { el.style.transform = ""; });
    document.addEventListener("pointermove", mover, { passive: true });
    document.addEventListener("pointerleave", soltar);
    return () => { document.removeEventListener("pointermove", mover); document.removeEventListener("pointerleave", soltar); soltar(); };
  }, []);
}

// ---------- tooltip ----------
// Qualquer elemento com data-dica="texto" mostra a dica ao passar o mouse ou ao receber foco.
export function Dicas() {
  const [dica, setDica] = useState(null);
  useEffect(() => {
    let alvo = null;
    const esconder = () => { alvo = null; setDica(null); };
    function mostrar(el, x) {
      const texto = el.getAttribute("data-dica");
      if (!texto) return;
      alvo = el;
      // Trecho que quebra em várias linhas: usa a linha mais perto do mouse.
      const linhas = [...el.getClientRects()];
      const r = linhas.find(l => x >= l.left && x <= l.right) || linhas[0] || el.getBoundingClientRect();
      const embaixo = r.top < 90;
      setDica({ texto, x: Math.min(Math.max(r.left + r.width / 2, 130), innerWidth - 130), y: embaixo ? r.bottom + 10 : r.top - 10, embaixo });
    }
    const sobre = e => { if (e.pointerType !== "touch") { const el = e.target.closest?.("[data-dica]"); if (el && el !== alvo) mostrar(el, e.clientX); } };
    const fora = e => { if (alvo && !alvo.contains(e.relatedTarget)) esconder(); };
    const foco = e => { const el = e.target.closest?.("[data-dica]"); if (el) mostrar(el, el.getBoundingClientRect().left); };
    document.addEventListener("pointerover", sobre);
    document.addEventListener("pointerout", fora);
    document.addEventListener("focusin", foco);
    document.addEventListener("focusout", esconder);
    addEventListener("scroll", esconder, { passive: true });
    return () => {
      document.removeEventListener("pointerover", sobre); document.removeEventListener("pointerout", fora);
      document.removeEventListener("focusin", foco); document.removeEventListener("focusout", esconder);
      removeEventListener("scroll", esconder);
    };
  }, []);
  if (!dica) return null;
  return <div className={"dica-flutuante" + (dica.embaixo ? " embaixo" : "")} role="tooltip" style={{ left: dica.x, top: dica.y }}>{dica.texto}</div>;
}

// ---------- toast ----------
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function Toasts({ children }) {
  const [lista, setLista] = useState([]);
  const fechar = useCallback(id => {
    setLista(l => l.map(t => (t.id === id ? { ...t, saindo: true } : t)));
    setTimeout(() => setLista(l => l.filter(t => t.id !== id)), 260);
  }, []);
  const toast = useCallback(({ tipo = "ok", msg, tempo = 4500 }) => {
    const id = Math.random().toString(36).slice(2);
    setLista(l => [...l.slice(-2), { id, tipo, msg, tempo }]);
  }, []);
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {lista.map(t => <Toast key={t.id} t={t} fechar={fechar} />)}
      </div>
    </ToastCtx.Provider>
  );
}

function Toast({ t, fechar }) {
  const [parado, setParado] = useState(false);
  useEffect(() => {
    if (parado || t.saindo) return;
    const id = setTimeout(() => fechar(t.id), t.tempo);
    return () => clearTimeout(id);
  }, [parado, t, fechar]);
  return (
    <div className={`toast ${t.tipo}${t.saindo ? " saindo" : ""}`} onPointerEnter={() => setParado(true)} onPointerLeave={() => setParado(false)}>
      <span className="toast-marca" aria-hidden="true" />
      <p>{t.msg}</p>
      <button className="toast-fechar" onClick={() => fechar(t.id)} aria-label="Fechar aviso">×</button>
      {!parado && !t.saindo && <i className="toast-tempo" style={{ animationDuration: t.tempo + "ms" }} />}
    </div>
  );
}

// ---------- modal ----------
// Usa o <dialog> do navegador: prende o foco, fecha com Esc e lê certo nos leitores de tela.
export function Modal({ aberto, aoFechar, titulo, children, id }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);
  return (
    <dialog ref={ref} className="modal" id={id} aria-labelledby={id ? id + "-titulo" : undefined}
      onCancel={e => { e.preventDefault(); aoFechar(); }}
      onClick={e => { if (e.target === ref.current) aoFechar(); }}>
      <div className="modal-caixa">
        <button className="modal-fechar" onClick={aoFechar} aria-label="Fechar">×</button>
        {titulo && <h2 id={id ? id + "-titulo" : undefined}>{titulo}</h2>}
        {children}
      </div>
    </dialog>
  );
}

// ---------- texto embaralhado ----------
// Troca de frase a cada "cada" ms: as letras viram símbolos aleatórios e se acomodam na frase nova.
const SIMBOLOS = "abcdefghijklmnopqrstuvwxyz%§#*+=/";
export function Embaralhar({ frases, cada = 3200, className = "" }) {
  const [partes, setPartes] = useState([{ t: frases[0] }]);
  useEffect(() => {
    let i = 0, quadro = 0, raf = 0, atual = frases[0];
    function para(alvo) {
      const de = atual; atual = alvo;
      const fila = Array.from({ length: Math.max(alvo.length, de.length) }, (_, k) => {
        const ini = Math.floor(Math.random() * 14);
        return { de: de[k] || "", para: alvo[k] || "", ini, fim: ini + 10 + Math.floor(Math.random() * 16) };
      });
      quadro = 0;
      const passo = () => {
        const out = []; let feitos = 0;
        for (const f of fila) {
          if (quadro >= f.fim) { feitos++; out.push({ t: f.para }); }
          else if (quadro >= f.ini) out.push({ t: f.para === " " ? " " : SIMBOLOS[(Math.random() * SIMBOLOS.length) | 0], s: true });
          else out.push({ t: f.de });
        }
        // junta letras seguidas do mesmo tipo (menos elementos na tela)
        setPartes(out.reduce((a, p) => (a.length && !!a[a.length - 1].s === !!p.s ? (a[a.length - 1].t += p.t, a) : [...a, { ...p }]), []));
        if (feitos < fila.length) { quadro++; raf = requestAnimationFrame(passo); }
      };
      passo();
    }
    const timer = setInterval(() => {
      const prox = frases[++i % frases.length];
      if (reduzMovimento()) { atual = prox; setPartes([{ t: prox }]); } else para(prox);
    }, cada);
    return () => { clearInterval(timer); cancelAnimationFrame(raf); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <span className={"embaralhado " + className}>{partes.map((p, k) => p.s ? <span key={k} className="simbolo">{p.t}</span> : p.t)}</span>;
}
