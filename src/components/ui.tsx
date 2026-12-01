import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { EASE, TituloPalavras } from './motion';
import { OFICINAS } from '../data/site';
import { ComSiglas } from './Sigla';

/** Rótulo de seção: as camadas do glifo sobem e o texto é revelado da esquerda */
export const Rotulo: React.FC<{ children: React.ReactNode; cor?: string; className?: string }> = ({ children, cor = 'var(--wb-orange)', className = '' }) => {
  const reduzir = useReducedMotion();
  return (
    <motion.p
      className={`rotulo ${className}`}
      initial={reduzir ? false : 'oculto'}
      whileInView="visivel"
      viewport={{ once: true, margin: '-40px' }}
    >
      <motion.span
        aria-hidden="true"
        className="glifo"
        style={{ color: cor }}
        variants={{ oculto: { scaleY: 0 }, visivel: { scaleY: 1, transition: { duration: 0.6, ease: EASE } } }}
      />
      <motion.span
        variants={{ oculto: { clipPath: 'inset(0 100% 0 0)' }, visivel: { clipPath: 'inset(0 0% 0 0)', transition: { duration: 0.7, ease: EASE, delay: 0.15 } } }}
      >
        {children}
      </motion.span>
    </motion.p>
  );
};

/** Título de seção padrão */
export const TituloSecao: React.FC<{ rotulo: string; titulo: string; texto?: React.ReactNode; cor?: string; id?: string }> = ({ rotulo, titulo, texto, cor, id }) => (
  <header className="max-w-3xl">
    <Rotulo cor={cor}>{rotulo}</Rotulo>
    <h2 id={id} className="mt-4 text-[clamp(1.9rem,4vw,3rem)] font-extrabold leading-[1.04] tracking-[-0.03em]">
      <TituloPalavras texto={titulo} />
    </h2>
    {texto && <p className="mt-4 text-[17px] leading-relaxed text-wb-ink-2">{typeof texto === 'string' ? <ComSiglas>{texto}</ComSiglas> : texto}</p>}
  </header>
);

/** Foto real com legenda em barra preta translúcida */
export const Foto: React.FC<{ src: string; legenda: string; alt: string; className?: string; posicao?: string }> = ({ src, legenda, alt, className = '', posicao = 'center 30%' }) => (
  <figure className={`group relative overflow-hidden rounded-2xl border border-wb-line bg-wb-bench ${className}`}>
    <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.04]" style={{ objectPosition: posicao }} />
    <figcaption className="foto-legenda">{legenda}</figcaption>
  </figure>
);

/** Cabeçalho das subpáginas */
export const CabecalhoPagina: React.FC<{ rotulo: string; titulo: string; texto: React.ReactNode; lateral?: React.ReactNode; cor?: string }> = ({ rotulo, titulo, texto, lateral, cor }) => (
  <section className="relative overflow-hidden px-4 pb-10 pt-28 sm:px-8 sm:pt-32">
    <div className="mx-auto grid max-w-[1240px] items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
      <div className="min-w-0">
        <Rotulo cor={cor}>{rotulo}</Rotulo>
        <h1 className="mt-5 text-[clamp(2.3rem,5.4vw,4.2rem)] font-extrabold leading-[0.98] tracking-[-0.035em]">
          <TituloPalavras texto={titulo} />
        </h1>
        <div className="wb-rise mt-6 max-w-[38rem] text-[17.5px] leading-relaxed text-wb-ink-2" style={{ animationDelay: '0.35s' }}>{typeof texto === 'string' ? <ComSiglas>{texto}</ComSiglas> : texto}</div>
      </div>
      {lateral && <div className="wb-rise min-w-0" style={{ animationDelay: '0.2s' }}>{lateral}</div>}
    </div>
  </section>
);

/** Navegação para a próxima subpágina da mesma oficina */
export const ProximaPagina: React.FC<{ atual: string }> = ({ atual }) => {
  const oficina = OFICINAS.find((o) => atual === `/${o.slug}` || atual.startsWith(`/${o.slug}/`))!;
  const rotas = [{ to: `/${oficina.slug}`, rotulo: 'Apresentação da oficina' }, ...oficina.paginas];
  const i = rotas.findIndex((r) => r.to === atual);
  const prox = rotas[(i + 1) % rotas.length];
  return (
    <nav aria-label="Próxima página" className="no-print px-4 pb-16 pt-6 sm:px-8">
      <Link to={prox.to} className="quadro group mx-auto flex max-w-[1240px] items-center justify-between gap-6 rounded-[24px] border-[1.5px] border-wb-ink px-6 py-8 transition-[transform,box-shadow] duration-500 ease-out-soft hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[6px_6px_0_var(--wb-orange)] sm:px-10 sm:py-10">
        <span className="min-w-0">
          <span className="font-key text-[12px] text-white/60">continue · {String(((i + 1) % rotas.length) + 1).padStart(2, '0')}/{String(rotas.length).padStart(2, '0')}</span>
          <span className="mt-1 block text-[clamp(1.5rem,3.6vw,2.6rem)] font-extrabold tracking-tight">{prox.rotulo}</span>
        </span>
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-wb-lime text-wb-ink transition-transform duration-500 ease-out-soft group-hover:-rotate-45">
          <ArrowRight className="h-6 w-6" />
        </span>
      </Link>
    </nav>
  );
};

/** Caixa de dica curta */
export const Dica: React.FC<{ titulo?: string; children: React.ReactNode; cor?: string }> = ({ titulo = 'Dica', children, cor = 'var(--wb-orange)' }) => (
  <div className="rounded-xl border border-wb-line bg-white p-4 text-[14.5px] leading-relaxed text-wb-ink-2">
    <p className="mb-1 flex items-center gap-2 text-[13px] font-bold text-wb-ink">
      <span aria-hidden="true" className="glifo" style={{ color: cor }} />
      {titulo}
    </p>
    {typeof children === 'string' ? <ComSiglas>{children}</ComSiglas> : children}
  </div>
);
