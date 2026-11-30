import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { Marca } from './Marca';
import { BotaoTema } from './BotaoTema';
import { OFICINAS } from '../data/site';

/** Páginas de uma oficina: apresentação + subpáginas do catálogo */
const paginasDa = (slug: string) => {
  const o = OFICINAS.find((x) => x.slug === slug)!;
  return [{ to: `/${o.slug}`, rotulo: 'Apresentação', curto: 'Oficina' }, ...o.paginas];
};

export const Navbar: React.FC = () => {
  const [rolou, setRolou] = useState(false);
  const [oculto, setOculto] = useState(false);
  const [aberto, setAberto] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const botaoRef = useRef<HTMLButtonElement>(null);
  const { pathname, hash } = useLocation();
  const atual = OFICINAS.find((o) => pathname === `/${o.slug}` || pathname.startsWith(`/${o.slug}/`));

  // Cabeçalho some ao descer e volta ao subir; barra de leitura embaixo dele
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
  const destino = atual ? '/' : '/#oficinas';

  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-wb-ink focus:px-4 focus:py-2 focus:text-white">
        Pular para o conteúdo
      </a>
      <header
        className={`no-print fixed inset-x-0 top-0 z-50 transition-[transform,background-color,border-color] duration-500 ease-out-soft ${
          oculto && !aberto ? '-translate-y-full' : 'translate-y-0'
        } ${rolou || aberto ? 'border-b-[1.5px] border-wb-ink bg-wb-canvas' : 'border-b-[1.5px] border-transparent'}`}
      >
        <div className="mx-auto flex h-[68px] max-w-[1340px] items-center justify-between gap-4 px-4 sm:px-8">
          <Link to="/" aria-label="Oficinas do Prof. Abner Lucas — início" className="min-w-0">
            <Marca />
          </Link>

          {/* Dentro de uma oficina: abas das subpáginas. Fora: atalho para o catálogo */}
          <nav aria-label={atual ? `Páginas da oficina ${atual.titulo}` : 'Navegação principal'} className="hidden items-center gap-1 rounded-[14px] border-[1.5px] border-wb-ink bg-white p-1 lg:flex">
            {atual ? (
              <>
                <span className="px-3 font-key text-[11.5px] font-bold" style={{ color: 'var(--wb-orange-ink)' }}>{atual.titulo}</span>
                {paginasDa(atual.slug).map((r) => (
                  <Link
                    key={r.to}
                    to={r.to}
                    aria-current={ativo(r.to) ? 'page' : undefined}
                    className={`relative rounded-[10px] px-3.5 py-2 text-[14px] font-semibold transition-colors ${ativo(r.to) ? 'text-[#11161d]' : 'text-wb-ink-2 hover:text-wb-ink'}`}
                  >
                    {ativo(r.to) && <motion.span layoutId="aba-ativa" className="absolute inset-0 rounded-[10px] bg-wb-lime" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                    <span className="relative">{r.curto}</span>
                  </Link>
                ))}
              </>
            ) : (
              <>
                <Link to="/" aria-current={pathname === '/' ? 'page' : undefined} className="rounded-[10px] bg-wb-lime px-4 py-2 text-[14px] font-semibold">Início</Link>
                <Link to="/#oficinas" className="rounded-[10px] px-4 py-2 text-[14px] font-semibold text-wb-ink-2 hover:text-wb-ink">Oficinas</Link>
                <Link to="/#como" className="rounded-[10px] px-4 py-2 text-[14px] font-semibold text-wb-ink-2 hover:text-wb-ink">Como funcionam</Link>
              </>
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <BotaoTema />
            <Link to={destino} className="wb-btn wb-btn-primary hidden h-11 px-5 text-[14.5px] sm:inline-flex">
              {atual ? 'Todas as oficinas' : 'Ver oficinas'}
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <button
              ref={botaoRef}
              type="button"
              onClick={() => setAberto((v) => !v)}
              aria-expanded={aberto}
              aria-controls="menu-movel"
              aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
              className="inline-flex h-11 items-center gap-2 rounded-[12px] border-[1.5px] border-wb-ink bg-white px-3 text-[14.5px] font-semibold lg:hidden"
            >
              {aberto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              <span className="max-[359px]:hidden">{aberto ? 'Fechar' : 'Menu'}</span>
            </button>
          </div>
        </div>
        <div aria-hidden="true" className="h-[3px] origin-left bg-wb-orange" style={{ transform: `scaleX(${progresso})` }} />

        {aberto && (
          <div id="menu-movel" className="wb-rise h-[calc(100dvh-71px)] overflow-y-auto bg-wb-canvas px-5 pb-10 pt-4 lg:hidden">
            <nav aria-label="Menu móvel">
              <Link to="/" className="flex items-center justify-between border-b-[1.5px] border-wb-ink py-4 text-[26px] font-extrabold">
                Todas as oficinas <ArrowUpRight className="h-5 w-5" />
              </Link>
              {OFICINAS.map((o) => (
                <div key={o.slug} className="mt-6">
                  <p className="rotulo"><span className="glifo" style={{ color: o.cor }} aria-hidden="true" />{o.titulo}</p>
                  <ul className="mt-2 divide-y divide-wb-line">
                    {paginasDa(o.slug).map((r, i) => (
                      <li key={r.to}>
                        <Link to={r.to} className={`flex items-baseline justify-between py-3.5 text-[21px] font-bold ${ativo(r.to) ? 'text-[color:var(--wb-orange-ink)]' : 'text-wb-ink'}`}>
                          {r.rotulo}
                          <span className="font-key text-[12px] text-wb-ink-3">0{i + 1}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <Link to={destino} className="wb-btn wb-btn-primary mt-8 h-13 w-full text-[16px]">
                {atual ? 'Todas as oficinas' : 'Ver oficinas'} <ArrowUpRight className="h-4 w-4" />
              </Link>
            </nav>
          </div>
        )}
      </header>
    </>
  );
};
