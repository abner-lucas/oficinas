import React from 'react';
import { SITE } from '../data/site';

/**
 * Monograma do portal: cabeça de robô cujos olhos são nós de uma rede neural ligados por
 * uma trilha de circuito — robótica, IA e cultura maker num símbolo só.
 * (A pilha de camadas fica como identidade da oficina de Impressão 3D.)
 */
export const Marca: React.FC<{ className?: string; claro?: boolean }> = ({ className = '', claro = false }) => {
  const fundo = claro ? '#fff' : 'var(--wb-ink)';
  const tinta = claro ? '#11161D' : 'var(--wb-canvas)';
  const olho = claro ? '#16803c' : 'var(--wb-logo-olho)';
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden="true">
        <rect x="1" y="1" width="38" height="38" rx="11" style={{ fill: fundo }} />
        {/* antena = nó de entrada */}
        <path d="M20 6.5v5" strokeWidth="2.2" strokeLinecap="round" style={{ stroke: tinta }} />
        <circle cx="20" cy="6.5" r="2.6" fill="#FF5A36" />
        {/* cabeça */}
        <rect x="7.5" y="11.5" width="25" height="19" rx="6" fill="none" strokeWidth="2.4" style={{ stroke: tinta }} />
        {/* olhos-nós ligados pela trilha */}
        <path d="M14.5 21h11" strokeWidth="2" strokeDasharray="2 2" style={{ stroke: tinta }} />
        <circle cx="14.5" cy="21" r="3.6" style={{ fill: olho }} />
        <circle cx="25.5" cy="21" r="3.6" style={{ fill: olho }} />
        {/* pés de bancada */}
        <path d="M13 34h14" strokeWidth="2.4" strokeLinecap="round" style={{ stroke: tinta }} />
      </svg>
      <span className="leading-none">
        <span className={`block text-[19px] font-extrabold tracking-[-0.03em] ${claro ? 'text-white' : 'text-wb-ink'}`}>{SITE.nome}</span>
        <span className={`mt-1 block font-key text-[10.5px] font-semibold ${claro ? 'text-white/70' : 'text-wb-ink-3'}`}>{SITE.professor}</span>
      </span>
    </span>
  );
};
