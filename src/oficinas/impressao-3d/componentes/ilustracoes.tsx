import React, { useEffect, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import type { IconeTag } from '../dados';

const MONO = "'JetBrains Mono Variable', ui-monospace, monospace";

/**
 * Impressora CoreXY em corte frontal: o cabeçote corre em X no alto,
 * a mesa desce uma camada por vez e a peça cresce (como na Centauri Carbon).
 */
export const ImpressoraCoreXY: React.FC<{ cor?: string; className?: string }> = ({ cor = '#FF6B35', className }) => {
  const reduzir = useReducedMotion();
  const [ciclo, setCiclo] = useState(0);
  const cabecoteX = useMotionValue(0);
  const filamentoD = useTransform(cabecoteX, (dx) => {
    const p = dx / 118;
    const c1x = 266 + 14 * p;
    const c1y = 28 - 10 * p;
    const c2x = 152 + 72 * p;
    const c2y = 24 - 10 * p;
    const ex = 93 + dx;
    return `M296 62 C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${ex.toFixed(1)} 53`;
  });

  useEffect(() => {
    if (reduzir) return;
    const id = setInterval(() => setCiclo((c) => c + 1), 16500);
    return () => clearInterval(id);
  }, [reduzir]);

  useEffect(() => {
    if (reduzir) {
      cabecoteX.set(0);
      return;
    }
    const ctrl = animate(cabecoteX, [0, 118, 0], {
      duration: 1.5,
      ease: 'easeInOut',
      repeat: Infinity,
    });
    return () => ctrl.stop();
  }, [reduzir, cabecoteX]);

  const camadas = 12;
  return (
    <svg viewBox="0 0 360 330" className={className} role="img" aria-label="Desenho de uma impressora 3D CoreXY imprimindo um chaveiro camada por camada">
      <defs>
        <linearGradient id="vidro" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      {/* Carretel lateral */}
      <g transform="translate(318 70)">
        <circle r="30" fill="#2a2f2d" />
        <circle r="24" fill={cor} />
        <circle r="24" fill="none" stroke="#000" strokeOpacity="0.15" strokeDasharray="2 3" />
        <circle r="7" fill="#e2dfd7" />
        <text y="48" textAnchor="middle" fontSize="9" fontFamily={MONO} fill="#3F4743">PLA 1,75</text>
      </g>
      {/* Gabinete */}
      <rect x="20" y="20" width="262" height="290" rx="14" fill="#1d2120" />
      <rect x="32" y="40" width="238" height="232" rx="6" fill="#262b29" />
      <rect x="32" y="40" width="238" height="232" rx="6" fill="url(#vidro)" opacity="0.25" />
      <rect x="20" y="278" width="262" height="32" rx="0" fill="#141816" />
      <circle className="led" cx="262" cy="294" r="4" fill="#1E8E3E" />
      <text x="36" y="298" fontSize="10" fontFamily={MONO} fill="#9aa39e">CoreXY · 256 mm³</text>
      {/* Trilho, filamento e cabeçote */}
      <rect x="40" y="62" width="222" height="7" rx="3" fill="#4b5350" />
      <motion.path d={filamentoD} fill="none" stroke={cor} strokeWidth="2" opacity="0.7" />
      <motion.g style={{ x: cabecoteX }}>
        <path d="M70 52h46v32l-8 10h-30l-8-10z" fill="#e8e5de" />
        <rect x="74" y="58" width="38" height="5" rx="2" fill={cor} />
        <path d="M89 94h8l-4 8z" fill="#c9a227" />
        <line x1="93" y1="102" x2="93" y2="116" stroke={cor} strokeWidth="3" className="fio-quente" />
        <text x="93" y="47" textAnchor="middle" fontSize="9" fontFamily={MONO} fill="#FF8A5C">210 °C</text>
      </motion.g>
      {/* Mesa + peça: descem juntas */}
      <g key={ciclo} className={reduzir ? '' : 'mesa-desce'}>
        {Array.from({ length: camadas }, (_, i) => (
          <rect
            key={i}
            x="78"
            y={116 - i * 3 + 2}
            width="150"
            height="3"
            rx="1"
            fill={cor}
            opacity={0.78 + (i % 2) * 0.22}
            className={reduzir ? '' : 'camada-svg'}
            style={reduzir ? undefined : { animationDelay: `${i * 1.2}s` }}
          />
        ))}
        <rect x="50" y="121" width="202" height="9" rx="2" fill="#c4b49a" />
        <rect x="50" y="121" width="202" height="3" fill="#d9cbb2" />
        <rect x="60" y="130" width="182" height="8" fill="#3a403e" />
        <text x="151" y="152" textAnchor="middle" fontSize="9" fontFamily={MONO} fill="#9aa39e">mesa PEI · 60 °C</text>
      </g>
      {/* Fusos de Z */}
      <line x1="44" y1="70" x2="44" y2="270" stroke="#4b5350" strokeWidth="3" />
      <line x1="258" y1="70" x2="258" y2="270" stroke="#4b5350" strokeWidth="3" />
    </svg>
  );
};

/** Ícones laterais da tag */
export const IconeTagSvg: React.FC<{ icone: IconeTag; x: number; y: number; s?: number; fill: string }> = ({ icone, x, y, s = 1, fill }) => {
  const t = `translate(${x} ${y}) scale(${s})`;
  if (icone === 'glifo')
    return (
      <g transform={t} fill={fill}>
        <path d="M0-12 12 0 0 12-12 0Z M0-6.5-6.5 0 0 6.5 6.5 0Z" fillRule="evenodd" />
        <path d="M0-3 3 0 0 3-3 0Z" />
      </g>
    );
  if (icone === 'canoa')
    return (
      <g transform={t} fill={fill}>
        <path d="M-14 2h28c-3 6-8 8-14 8s-11-2-14-8z" />
        <circle cx="-2" cy="-7" r="3" />
        <path d="M-4-4h4l1 6h-6z" />
        <path d="M4-12l-9 14" stroke={fill} strokeWidth="1.6" />
      </g>
    );
  if (icone === 'robo')
    return (
      <g transform={t} fill={fill}>
        <rect x="-9" y="-8" width="18" height="14" rx="3" />
        <rect x="-1" y="-13" width="2" height="5" />
        <circle cy="-13" r="2" />
        <circle cx="-4" cy="-1" r="2" fill="#fff" opacity="0.85" />
        <circle cx="4" cy="-1" r="2" fill="#fff" opacity="0.85" />
        <rect x="-7" y="7" width="14" height="4" rx="1" />
      </g>
    );
  // engrenagem
  const dentes = Array.from({ length: 8 }, (_, i) => (
    <rect key={i} x="-2.2" y="-12" width="4.4" height="6" rx="1" transform={`rotate(${i * 45})`} />
  ));
  return (
    <g transform={t} fill={fill}>
      {dentes}
      <circle r="8" />
      <circle r="3" fill="#fff" opacity="0.85" />
    </g>
  );
};

/**
 * Chaveiro 50 × 22 × 3,2 mm sobre a mesa milimetrada, com o nome em relevo e cotas.
 * Escala: 5 px = 1 mm.
 */
export const ChaveiroSvg: React.FC<{ texto: string; cor: string; icone: IconeTag; className?: string }> = ({ texto, cor, icone, className }) => {
  const K = 5;
  const W = 50 * K, H = 22 * K, ox = 70, oy = 70, esp = 16; // espessura desenhada em perspectiva
  const nome = texto.trim() || 'SEU NOME';
  const tam = Math.min(46, (W - 120) / Math.max(4, nome.length) * 1.75);
  return (
    <svg viewBox="0 0 400 300" className={className} role="img" aria-label={`Prévia do chaveiro com o texto ${nome} em relevo, 50 por 22 milímetros`}>
      <defs>
        <pattern id="mm" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M10 0H0V10" fill="none" stroke="#fff" strokeOpacity="0.06" />
        </pattern>
        <pattern id="cm" width="50" height="50" patternUnits="userSpaceOnUse">
          <path d="M50 0H0V50" fill="none" stroke="#fff" strokeOpacity="0.14" />
        </pattern>
      </defs>
      <rect width="400" height="300" rx="18" fill="#1d2120" />
      <rect width="400" height="300" rx="18" fill="url(#mm)" />
      <rect width="400" height="300" rx="18" fill="url(#cm)" />
      {/* sombra e lateral (espessura) */}
      <rect x={ox + 6} y={oy + esp + 8} width={W} height={H} rx="22" fill="#000" opacity="0.35" />
      <rect x={ox} y={oy + esp} width={W} height={H} rx="22" fill={cor} />
      <rect x={ox} y={oy + esp} width={W} height={H} rx="22" fill="#000" opacity="0.32" />
      {/* topo */}
      <rect x={ox} y={oy} width={W} height={H} rx="22" fill={cor} />
      <rect x={ox} y={oy} width={W} height={H} rx="22" fill="url(#mm)" opacity="0.5" />
      {/* furo da argola */}
      <circle cx={ox + 24} cy={oy + H / 2} r="11" fill="#1d2120" />
      <circle cx={ox + 24} cy={oy + H / 2 + 4} r="11" fill="#000" opacity="0.25" />
      <IconeTagSvg icone={icone} x={ox + 62} y={oy + H / 2} s={1.6} fill="#fff" />
      {/* relevo do texto: camada escura deslocada + face clara */}
      <text x={ox + 82 + (W - 92) / 2} y={oy + H / 2 + tam * 0.36 + 4} textAnchor="middle" fontSize={tam} fontWeight="800" fill="#000" opacity="0.35" fontFamily="'Bricolage Grotesque Variable', sans-serif">{nome}</text>
      <text x={ox + 82 + (W - 92) / 2} y={oy + H / 2 + tam * 0.36} textAnchor="middle" fontSize={tam} fontWeight="800" fill="#fff" fontFamily="'Bricolage Grotesque Variable', sans-serif">{nome}</text>
      {/* cotas */}
      <g stroke="#EAB308" strokeWidth="1.2" fill="#EAB308" fontFamily={MONO} fontSize="11">
        <line x1={ox} y1={oy - 22} x2={ox + W} y2={oy - 22} />
        <line x1={ox} y1={oy - 28} x2={ox} y2={oy - 10} />
        <line x1={ox + W} y1={oy - 28} x2={ox + W} y2={oy - 10} />
        <text x={ox + W / 2} y={oy - 28} textAnchor="middle" stroke="none">50,0 mm</text>
        <line x1={ox - 22} y1={oy} x2={ox - 22} y2={oy + H} />
        <line x1={ox - 28} y1={oy} x2={ox - 10} y2={oy} />
        <line x1={ox - 28} y1={oy + H} x2={ox - 10} y2={oy + H} />
        <text x={ox - 30} y={oy + H / 2} textAnchor="middle" stroke="none" transform={`rotate(-90 ${ox - 30} ${oy + H / 2})`}>22,0 mm</text>
        <line x1={ox + W + 14} y1={oy + H - 2} x2={ox + W + 14} y2={oy + H + esp} />
        <text x={ox + W + 20} y={oy + H + esp / 2 + 4} stroke="none">3,2</text>
      </g>
      <text x="20" y="282" fontFamily={MONO} fontSize="11" fill="#9aa39e">relevo +1,0 mm · camada 0,20 mm · PLA</text>
    </svg>
  );
};

/** Pequenas ilustrações das 4 etapas do roteiro */
export const IlustracaoEtapa: React.FC<{ n: string; cor: string }> = ({ n, cor }) => {
  const base = { viewBox: '0 0 160 110', className: 'h-full w-full', 'aria-hidden': true } as const;
  if (n === '01')
    return (
      <svg {...base}>
        {/* caminho do filamento: carretel → extrusora → bico → mesa */}
        <circle cx="26" cy="30" r="18" fill="none" stroke={cor} strokeWidth="6" />
        <circle cx="26" cy="30" r="5" fill="currentColor" opacity="0.3" />
        <path d="M44 30 H80 V58" fill="none" stroke={cor} strokeWidth="2.5" strokeDasharray="4 3" />
        <rect x="68" y="40" width="24" height="16" rx="3" fill="currentColor" opacity="0.85" />
        <path d="M74 56h12l-6 10z" fill="#c9a227" />
        <rect x="40" y="84" width="88" height="6" rx="2" fill="currentColor" opacity="0.35" />
        {[0, 1, 2, 3].map((i) => <rect key={i} x="58" y={78 - i * 5} width="44" height="4" rx="1" fill={cor} opacity={0.6 + i * 0.1} />)}
        <text x="112" y="62" fontSize="9" fontFamily={MONO} fill="currentColor">210°</text>
        <text x="112" y="100" fontSize="9" fontFamily={MONO} fill="currentColor">60°</text>
      </svg>
    );
  if (n === '02')
    return (
      <svg {...base}>
        {/* arquivo STL + lupa + paquímetro */}
        <path d="M14 12h34l12 12v46H14z" fill="#fff" stroke="currentColor" strokeWidth="1.5" />
        <path d="M48 12v12h12" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M24 56l13-22 13 22z M24 56l13-8 13 8 M37 34v14" fill="none" stroke={cor} strokeWidth="1.5" />
        <text x="18" y="66" fontSize="8" fontFamily={MONO} fill="currentColor">.STL</text>
        <circle cx="70" cy="52" r="12" fill="none" stroke="currentColor" strokeWidth="3" />
        <path d="M79 61l10 10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        <rect x="64" y="84" width="88" height="8" rx="1.5" fill="currentColor" opacity="0.8" />
        <path d="M70 84v-14h6v14 M120 84v-14h6v14" fill={cor} />
        <rect x="100" y="70" width="30" height="12" rx="2" fill="#1d2120" />
        <text x="115" y="79" textAnchor="middle" fontSize="7.5" fontFamily={MONO} fill="#EAB308">50.0</text>
      </svg>
    );
  if (n === '03')
    return (
      <svg {...base}>
        {/* fatias de uma peça + texto em relevo */}
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${30 + i * 2} ${86 - i * 7}h${100 - i * 4}l-10 6h-${100 - i * 4}z`} fill={cor} opacity={0.35 + i * 0.07} />
        ))}
        <text x="80" y="28" textAnchor="middle" fontSize="13" fontWeight="800" fill="currentColor">NOME</text>
        <path d="M58 32h44" stroke={cor} strokeWidth="2" strokeDasharray="2 2" />
        <text x="140" y="100" textAnchor="end" fontSize="8" fontFamily={MONO} fill="currentColor">0.20 mm</text>
      </svg>
    );
  return (
    <svg {...base}>
      {/* caneta 3D desenhando no ar */}
      <g transform="rotate(-35 70 50)">
        <rect x="40" y="40" width="70" height="16" rx="8" fill="currentColor" opacity="0.85" />
        <path d="M40 44l-12 4 12 4z" fill="#c9a227" />
        <circle cx="96" cy="48" r="3" fill={cor} />
      </g>
      <path d="M30 70c10-20 30 10 40-6s26-2 30 10 20 8 30-6" fill="none" stroke={cor} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M18 92h124" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2" />
    </svg>
  );
};
