import React from 'react';
import { SITE } from '../data/site';

/** Monograma: três camadas empilhadas, como uma peça saindo da impressora, e o nome do portal */
export const Marca: React.FC<{ className?: string; claro?: boolean }> = ({ className = '', claro = false }) => (
  <span className={`inline-flex items-center gap-2.5 ${className}`}>
    <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="38" height="38" rx="11" style={{ fill: claro ? '#fff' : 'var(--wb-ink)' }} />
      <rect x="7" y="26" width="26" height="6" rx="3" fill="#D4FF3A" />
      <rect x="10" y="18.5" width="20" height="6" rx="3" fill="#FF5A36" />
      <rect x="14" y="11" width="13" height="6" rx="3" style={{ fill: claro ? '#11161D' : 'var(--wb-canvas)' }} />
    </svg>
    <span className="leading-none">
      <span className={`block text-[19px] font-extrabold tracking-[-0.03em] ${claro ? 'text-white' : 'text-wb-ink'}`}>{SITE.nome}</span>
      <span className={`mt-1 block font-key text-[10.5px] font-semibold ${claro ? 'text-white/70' : 'text-wb-ink-3'}`}>{SITE.professor.toLowerCase()}</span>
    </span>
  </span>
);
