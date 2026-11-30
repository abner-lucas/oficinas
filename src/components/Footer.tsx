import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, MapPin } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { CONTATO, FATIADORES, REPOSITORIOS, ROTAS } from '../data/oficina';

const linkExt = 'inline-flex items-center gap-1 py-1.5 text-[14px] text-wb-ink-2 transition-colors hover:text-wb-ink';

export const Footer: React.FC = () => (
  <footer className="no-print border-t border-wb-line bg-wb-bench">
    <div className="mx-auto grid max-w-[1320px] grid-cols-2 gap-x-8 gap-y-10 px-5 py-14 sm:px-8 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
      <div className="col-span-2 md:col-span-1">
        <BrandLogo size="md" />
        <p className="mt-5 max-w-[32em] text-[14.5px] leading-[1.65] text-wb-ink-2">
          Oficina prática de introdução à impressão 3D do <strong>{CONTATO.lab}</strong>, {CONTATO.campus}. Do modelo pronto à peça na mão.
        </p>
        <div className="mt-5 space-y-2 text-[13.5px] text-wb-ink-2">
          <p className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0 text-wb-green" />Breves, Arquipélago do Marajó, Pará</p>
          <p className="flex items-center gap-2">
            <Mail className="h-4 w-4 shrink-0 text-[color:var(--wb-orange-ink)]" />
            <a href={`mailto:${CONTATO.email}`} className="hover:text-wb-ink">{CONTATO.email}</a>
          </p>
          <p className="flex items-center gap-2">
            <ArrowUpRight className="h-4 w-4 shrink-0 text-wb-blue" />
            <a href={CONTATO.site} target="_blank" rel="noopener noreferrer" className="hover:text-wb-ink">makermarajo.com</a>
          </p>
        </div>
      </div>
      <nav aria-label="Páginas da oficina (rodapé)">
        <p className="text-[15px] font-bold">Oficina</p>
        <ul className="mt-3">
          {ROTAS.map((r) => (
            <li key={r.to}><Link to={r.to} className={linkExt}>{r.rotulo}</Link></li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Repositórios de modelos">
        <p className="text-[15px] font-bold">Modelos grátis</p>
        <ul className="mt-3">
          {REPOSITORIOS.map((r) => (
            <li key={r.nome}><a href={r.url} target="_blank" rel="noopener noreferrer" className={linkExt}>{r.nome}<ArrowUpRight className="h-3.5 w-3.5" /></a></li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Fatiadores">
        <p className="text-[15px] font-bold">Fatiadores</p>
        <ul className="mt-3">
          {FATIADORES.map((r) => (
            <li key={r.nome}><a href={r.url} target="_blank" rel="noopener noreferrer" className={linkExt}>{r.nome}<ArrowUpRight className="h-3.5 w-3.5" /></a></li>
          ))}
        </ul>
      </nav>
    </div>
    <div className="border-t border-wb-line">
      <p className="mx-auto max-w-[1320px] px-5 py-5 text-[12.5px] text-wb-ink-3 sm:px-8">
        © 2026 {CONTATO.lab} · Instituto Federal de Educação, Ciência e Tecnologia do Pará — Campus Breves
      </p>
    </div>
  </footer>
);
