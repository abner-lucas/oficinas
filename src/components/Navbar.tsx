import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ROTAS } from '../data/oficina';

export const Navbar: React.FC = () => {
  const [rolou, setRolou] = useState(false);
  const [oculto, setOculto] = useState(false);
  const [aberto, setAberto] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const botaoRef = useRef<HTMLButtonElement>(null);
  const { pathname, hash } = useLocation();

  // Cabeçalho some ao descer e volta ao subir; barra de leitura no rodapé dele
  useEffect(() => {
    let ultimo = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setRolou(y > 12);
      if (y > 260 && y > ultimo + 4) setOculto(true);
      else if (y < ultimo - 4 || y <= 260) setOculto(false);
      ultimo = y;
      const max = document.documentElement.scrollHeight - innerHeight;
      setProgresso(max > 0 ? y / max : 0);
    };
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setAberto(false);
    if (hash) requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
    else scrollTo({ top: 0 });
  }, [pathname, hash]);

  useEffect(() => {
    if (!aberto) return;
    const html = document.documentElement;
    html.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAberto(false);
        botaoRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      html.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [aberto]);

  const ativo = (to: string) => pathname.replace(/\/$/, '') === to;

  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-wb-ink focus:px-4 focus:py-2 focus:text-white">
        Pular para o conteúdo
      </a>
      <header
        className={`no-print fixed inset-x-0 top-0 z-50 transition-[transform,background-color,border-color] duration-500 ease-out-soft ${
          oculto && !aberto ? '-translate-y-full' : 'translate-y-0'
        } ${rolou || aberto ? 'border-b border-wb-line bg-wb-canvas/92 backdrop-blur-md' : 'border-b border-transparent'}`}
      >
        <div className="mx-auto flex h-[68px] max-w-[1340px] items-center justify-between gap-4 px-4 sm:px-8">
          <Link to="/oficinas/impressao-3d" aria-label="Oficina de Impressão 3D — início" className="flex min-w-0 items-center gap-3">
            <BrandLogo size="sm" showCampus={false} />
            <span className="hidden border-l border-wb-line pl-3 text-[13px] font-semibold leading-tight text-wb-ink-2 sm:block">
              Oficina de
              <br />
              Impressão 3D
            </span>
          </Link>

          <nav aria-label="Páginas da oficina" className="hidden items-center gap-1 rounded-full border border-wb-line bg-white p-1 lg:flex">
            {ROTAS.map((r) => (
              <Link
                key={r.to}
                to={r.to}
                aria-current={ativo(r.to) ? 'page' : undefined}
                className={`relative rounded-full px-4 py-2 text-[14px] font-semibold transition-colors ${
                  ativo(r.to) ? 'text-white' : 'text-wb-ink-2 hover:text-wb-ink'
                }`}
              >
                {ativo(r.to) && (
                  <motion.span layoutId="aba-ativa" className="absolute inset-0 rounded-full bg-wb-ink" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
                )}
                <span className="relative">{r.curto}</span>
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link to="/oficinas/impressao-3d#reservar" className="wb-btn wb-btn-primary hidden h-11 px-5 text-[14.5px] sm:inline-flex">
              Reservar vaga
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <button
              ref={botaoRef}
              type="button"
              onClick={() => setAberto((v) => !v)}
              aria-expanded={aberto}
              aria-controls="menu-movel"
              aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
              className="inline-flex h-11 items-center gap-2 rounded-[10px] px-3 text-[14.5px] font-semibold hover:bg-wb-bench lg:hidden"
            >
              {aberto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              <span className="max-[359px]:hidden">{aberto ? 'Fechar' : 'Menu'}</span>
            </button>
          </div>
        </div>
        <div aria-hidden="true" className="h-[2px] origin-left bg-wb-orange" style={{ transform: `scaleX(${progresso})` }} />

        {aberto && (
          <div id="menu-movel" className="wb-rise h-[calc(100dvh-70px)] overflow-y-auto bg-wb-canvas px-5 pb-10 pt-4 lg:hidden">
            <nav aria-label="Páginas da oficina (móvel)">
              <ul className="divide-y divide-wb-line border-b border-wb-line">
                {ROTAS.map((r, i) => (
                  <li key={r.to}>
                    <Link to={r.to} className={`flex items-baseline justify-between py-4 text-[26px] font-bold leading-none ${ativo(r.to) ? 'text-[color:var(--wb-orange-ink)]' : 'text-wb-ink'}`}>
                      {r.rotulo}
                      <span className="font-key text-[12px] text-wb-ink-3">0{i + 1}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link to="/oficinas/impressao-3d#reservar" className="wb-btn wb-btn-primary mt-8 h-13 w-full text-[16px]">
                Reservar vaga <ArrowUpRight className="h-4 w-4" />
              </Link>
            </nav>
          </div>
        )}
      </header>
    </>
  );
};
