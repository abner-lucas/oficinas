import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, ArrowUpRight, Mail, MapPin } from 'lucide-react';
import { Marca } from './Marca';
import { OFICINAS, SITE } from '../data/site';

const link = 'inline-flex items-center gap-1 py-1.5 text-[14px] text-white/75 transition-colors hover:text-white';

export const Footer: React.FC = () => (
  <footer className="no-print quadro mt-8">
    <div className="mx-auto grid max-w-[1320px] gap-x-10 gap-y-10 px-5 py-14 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr]">
      <div>
        <Marca claro />
        <p className="mt-5 max-w-[30em] text-[15px] leading-relaxed text-white/75">
          Oficinas práticas ministradas pelo {SITE.professor} no {SITE.instituicao}. Cada oficina tem material online para praticar antes e continuar depois.
        </p>
        <div className="mt-5 space-y-2 text-[13.5px] text-white/75">
          <p className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0 text-wb-lime" />{SITE.local} · {SITE.cidade}</p>
          <p className="flex items-center gap-2">
            <Mail className="h-4 w-4 shrink-0 text-wb-lime" />
            <a href={`mailto:${SITE.email}`} className="hover:text-white">{SITE.email}</a>
          </p>
        </div>
      </div>
      {OFICINAS.map((o) => (
        <nav key={o.slug} aria-label={`Oficina ${o.titulo}`}>
          <p className="flex items-center gap-2 text-[15px] font-bold"><span className="glifo" style={{ color: o.cor }} aria-hidden="true" />{o.titulo}</p>
          <ul className="mt-3">
            <li><Link to={`/${o.slug}`} className={link}>Apresentação</Link></li>
            {o.paginas.map((p) => (
              <li key={p.to}><Link to={p.to} className={link}>{p.rotulo}</Link></li>
            ))}
          </ul>
        </nav>
      ))}
      <nav aria-label="Portal">
        <p className="text-[15px] font-bold">Portal</p>
        <ul className="mt-3">
          <li><Link to="/" className={link}>Todas as oficinas</Link></li>
          <li><a href={SITE.localSite} target="_blank" rel="noopener noreferrer" className={link}>Local: {SITE.local}<ArrowUpRight className="h-3.5 w-3.5" /></a></li>
        </ul>
      </nav>
    </div>
    <div className="border-t border-white/10">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <p className="font-key text-[12px] text-white/55">
          © 2026 {SITE.professor} · {SITE.instituicao}
        </p>
        <button
          type="button"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
            })
          }
          className="wb-btn wb-btn-primary h-10 min-h-[40px] px-4 text-[13.5px]"
          aria-label="Voltar ao topo da página"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
          Voltar ao topo
        </button>
      </div>
    </div>
  </footer>
);
