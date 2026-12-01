import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { buscarSigla, partesComSiglas } from '../data/siglas';

/** Sigla sublinhada: passar o mouse, focar ou tocar mostra o significado */
export const Sigla: React.FC<{ s: string; children?: React.ReactNode }> = ({ s, children }) => {
  const info = buscarSigla(s);
  const [aberta, setAberta] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const balao = useRef<HTMLSpanElement>(null);
  const id = useId();

  // Balão vai para o <body> (as seções animadas recortam o que passa da borda) e fica dentro da tela
  const posicionar = () => {
    if (!botao.current || !balao.current) return;
    const b = botao.current.getBoundingClientRect();
    const w = balao.current.offsetWidth, h = balao.current.offsetHeight, m = 12;
    const left = Math.min(Math.max(m, b.left + b.width / 2 - w / 2), innerWidth - w - m);
    const acima = b.bottom + 8 + h > innerHeight - m && b.top - 8 - h > m;
    setPos({ left, top: acima ? b.top - 8 - h : b.bottom + 8 });
  };
  useLayoutEffect(() => (aberta ? posicionar() : setPos(null)), [aberta]);

  useEffect(() => {
    if (!aberta) return;
    const fechar = () => setAberta(false);
    const fora = (e: PointerEvent) => !botao.current?.contains(e.target as Node) && fechar();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && fechar();
    document.addEventListener('pointerdown', fora);
    document.addEventListener('keydown', esc);
    addEventListener('scroll', posicionar, { passive: true });
    addEventListener('resize', posicionar);
    return () => {
      document.removeEventListener('pointerdown', fora);
      document.removeEventListener('keydown', esc);
      removeEventListener('scroll', posicionar);
      removeEventListener('resize', posicionar);
    };
  }, [aberta]);

  if (!info) return <>{children ?? s}</>;
  return (
    <>
      <button
        ref={botao}
        type="button"
        className="sigla"
        aria-expanded={aberta}
        aria-describedby={aberta ? id : undefined}
        onClick={() => setAberta((v) => !v)}
        onMouseEnter={() => setAberta(true)}
        onMouseLeave={() => setAberta(false)}
        onFocus={() => setAberta(true)}
        onBlur={() => setAberta(false)}
      >
        <abbr title={info.extenso}>{children ?? s}</abbr>
      </button>
      {aberta &&
        createPortal(
          <span
            ref={balao}
            id={id}
            role="tooltip"
            className="sigla-balao"
            style={pos ? { left: pos.left, top: pos.top } : { left: -9999, top: 0, visibility: 'hidden' }}
          >
            <span className="block font-key text-[11px] font-bold text-[color:var(--wb-orange-ink)]">{info.sigla}</span>
            <span className="block text-[14px] font-bold leading-snug">{info.extenso}</span>
            <span className="mt-1 block text-[13px] leading-snug text-wb-ink-2">{info.explica}</span>
          </span>,
          document.body
        )}
    </>
  );
};

/** Texto comum com as siglas da lista marcadas automaticamente */
export const ComSiglas: React.FC<{ children: string }> = ({ children }) => (
  <>
    {partesComSiglas(children).map((p, i) => (typeof p === 'string' ? <React.Fragment key={i}>{p}</React.Fragment> : <Sigla key={i} s={p.sigla} />))}
  </>
);
