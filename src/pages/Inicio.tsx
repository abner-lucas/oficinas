import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Clock, Gift, Globe, Mail, Users } from 'lucide-react';
import { Cascata, CascataItem, Revelar, SecaoViva, TituloPalavras } from '../components/motion';
import { Rotulo, TituloSecao } from '../components/ui';
import { OFICINAS, SITE } from '../data/site';
import { ComSiglas } from '../components/Sigla';

const PRINCIPIOS = [
  { n: '01', t: 'Mão na massa desde o começo', d: 'A explicação vem junto com a prática, na bancada. Pouco slide, muita peça na mão.' },
  { n: '02', t: 'Sem pré-requisito', d: 'Cada oficina parte do zero e mostra o caminho mais curto até um resultado real.' },
  { n: '03', t: 'Você leva algo pronto', d: 'Toda oficina termina com uma peça, um projeto ou um arquivo que é seu.' },
  { n: '04', t: 'Material para continuar', d: 'Simuladores, guias e resumos ficam online para praticar antes e depois.' },
];

/** Rede neural ao fundo: nós e conexões por onde passam pulsos de sinal */
const NOS: [number, number][] = [[60, 70], [70, 190], [140, 120], [150, 250], [360, 60], [430, 150], [440, 260], [350, 190]];
const LIGACOES: [number, number][] = [[0, 2], [1, 2], [1, 3], [2, 3], [4, 7], [5, 7], [6, 7], [4, 5], [5, 6]];

/**
 * Bancada do portal: um robô (robótica) cujos olhos acompanham o ponteiro, ligado a uma
 * rede neural (IA) com pulsos de sinal, e uma engrenagem girando (cultura maker).
 */
const BancadaHero: React.FC = () => {
  const ref = useRef<SVGSVGElement>(null);
  const [olho, setOlho] = useState({ x: 0, y: 0 });
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const mover = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        // centro da tela do robô no SVG (250, 190 de 500 × 400)
        const dx = e.clientX - (r.left + r.width * 0.5), dy = e.clientY - (r.top + r.height * 0.475);
        const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 260);
        setOlho({ x: (dx / d) * 7 * k, y: (dy / d) * 5 * k });
      });
    };
    addEventListener('pointermove', mover, { passive: true });
    return () => {
      removeEventListener('pointermove', mover);
      cancelAnimationFrame(raf);
    };
  }, []);

  const tinta = { stroke: 'var(--wb-ink)' };
  return (
    <div className="relative mx-auto aspect-[5/4] w-full max-w-[540px]">
      <svg ref={ref} viewBox="0 0 500 400" className="absolute inset-0 h-full w-full" role="img" aria-label="Ilustração: um robô sobre a bancada, ligado a uma rede neural com sinais passando e uma engrenagem girando">
        {/* rede neural */}
        {LIGACOES.map(([a, b], i) => (
          <g key={i}>
            <line x1={NOS[a][0]} y1={NOS[a][1]} x2={NOS[b][0]} y2={NOS[b][1]} strokeWidth="2" style={{ ...tinta, strokeOpacity: 0.22 }} />
            <line
              x1={NOS[a][0]}
              y1={NOS[a][1]}
              x2={NOS[b][0]}
              y2={NOS[b][1]}
              pathLength={100}
              strokeWidth="3.5"
              strokeLinecap="round"
              className="pulso"
              stroke={['#D4FF3A', '#FF5A36', '#2563EB'][i % 3]}
              style={{ animationDelay: `${(i * 0.37) % 2.4}s` }}
            />
          </g>
        ))}
        {/* ligação da rede ao robô */}
        <path d="M150 250 C190 262 196 236 200 222 M350 190 C326 196 312 202 300 212" fill="none" strokeWidth="2" strokeDasharray="4 4" style={{ ...tinta, strokeOpacity: 0.4 }} />
        {NOS.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 11 : 8} strokeWidth="2" style={{ ...tinta, fill: i % 4 === 1 ? '#D4FF3A' : 'var(--wb-paper)' }} />
        ))}

        {/* engrenagem (maker) */}
        <g transform="translate(418 342)">
          <g className="gira">
            {Array.from({ length: 10 }, (_, i) => (
              <rect key={i} x="-6" y="-38" width="12" height="14" rx="3" fill="#F5B700" strokeWidth="2" transform={`rotate(${i * 36})`} style={tinta} />
            ))}
            <circle r="27" fill="#F5B700" strokeWidth="2" style={tinta} />
            <circle r="9" strokeWidth="2" style={{ ...tinta, fill: 'var(--wb-canvas)' }} />
          </g>
        </g>

        {/* bancada */}
        <rect x="40" y="338" width="330" height="16" rx="8" className="tinta" />
        <rect x="70" y="354" width="13" height="40" className="tinta" />
        <rect x="330" y="354" width="13" height="40" className="tinta" />

        {/* robô: esteiras */}
        <rect x="168" y="300" width="164" height="36" rx="18" strokeWidth="2.5" style={{ ...tinta, fill: 'var(--wb-ink)' }} />
        {[188, 222, 256, 290, 312].map((x) => (
          <circle key={x} cx={x} cy="318" r="9" fill="#9aa1a9" strokeWidth="2" style={tinta} />
        ))}
        {/* corpo com placa de circuito */}
        <rect x="185" y="238" width="130" height="66" rx="14" fill="#2563EB" strokeWidth="2.5" style={tinta} />
        <path d="M200 255h30v14h20 M280 255v20h20 M215 290h40" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" />
        <circle cx="250" cy="269" r="5" fill="#D4FF3A" className="led" />
        {/* braços: um segura uma chave inglesa */}
        <path d="M315 262 l30 -18" strokeWidth="9" strokeLinecap="round" style={tinta} />
        <path d="M342 246 l16 -30" strokeWidth="6" strokeLinecap="round" stroke="#9aa1a9" />
        <circle cx="360" cy="212" r="9" fill="none" stroke="#9aa1a9" strokeWidth="6" />
        <path d="M185 262 l-26 14" strokeWidth="9" strokeLinecap="round" style={tinta} />
        {/* pescoço e cabeça */}
        <rect x="238" y="222" width="24" height="18" fill="#9aa1a9" strokeWidth="2" style={tinta} />
        <rect x="180" y="150" width="140" height="78" rx="20" strokeWidth="2.5" style={{ ...tinta, fill: 'var(--wb-paper)' }} />
        <rect x="196" y="164" width="108" height="50" rx="12" fill="#11161D" />
        <g transform={`translate(${olho.x} ${olho.y})`}>
          <g className="pisca">
            <circle cx="228" cy="189" r="10" fill="#D4FF3A" />
            <circle cx="272" cy="189" r="10" fill="#D4FF3A" />
          </g>
        </g>
        {/* antena */}
        <path d="M250 150v-26" strokeWidth="3" style={tinta} />
        <circle cx="250" cy="118" r="9" fill="#FF5A36" strokeWidth="2" className="led" style={tinta} />
      </svg>
      <span aria-hidden="true" className="flutua absolute left-[2%] top-[0%] rounded-full border-[1.5px] border-wb-ink bg-wb-lime px-3 py-1.5 font-key text-[12px] font-bold text-[#11161d] shadow-[3px_3px_0_var(--wb-ink)]" style={{ ['--giro' as string]: '-5deg' }}>
        robótica
      </span>
      <span aria-hidden="true" className="flutua absolute right-[0%] top-[24%] rounded-full border-[1.5px] border-wb-ink bg-white px-3 py-1.5 font-key text-[12px] font-bold shadow-[3px_3px_0_var(--wb-ink)]" style={{ ['--giro' as string]: '6deg', animationDelay: '-2s' }}>
        inteligência artificial
      </span>
      <span aria-hidden="true" className="flutua absolute bottom-[34%] left-[4%] rounded-full border-[1.5px] border-wb-ink bg-wb-orange px-3 py-1.5 font-key text-[12px] font-bold text-[#11161d] shadow-[3px_3px_0_var(--wb-ink)]" style={{ ['--giro' as string]: '-4deg', animationDelay: '-4s' }}>
        maker
      </span>
    </div>
  );
};

export const Inicio: React.FC = () => (
  <div className="portal">
    <section className="relative overflow-hidden px-4 pb-16 pt-28 sm:px-8 sm:pt-32">
      <div className="mx-auto grid max-w-[1240px] items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div className="min-w-0">
          <h1 className="text-[clamp(2.8rem,7vw,5.6rem)] font-extrabold leading-[0.95] tracking-[-0.03em]">
            <TituloPalavras texto="Oficinas para" />{' '}
            <span className="acento"><TituloPalavras texto="aprender fazendo." inicio={2} /></span>
          </h1>
          <p className="wb-rise mt-7 max-w-[34rem] text-[18.5px] leading-relaxed text-wb-ink-2" style={{ animationDelay: '0.4s' }}>
            Encontros curtos e práticos de robótica, cultura maker e inteligência artificial, abertos a estudantes, servidores e comunidade. Você chega sem saber e sai com algo feito por você, e o material continua aqui.
          </p>
          <div className="wb-rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: '0.55s' }}>
            <a href="#oficinas" className="wb-btn wb-btn-primary h-13 px-6 text-[16px]">Ver oficinas <ArrowRight className="h-4 w-4" /></a>
            <a href="#como" className="wb-btn h-13 bg-white px-6 text-[16px]">Como funcionam</a>
          </div>
        </div>
        <div className="wb-rise min-w-0" style={{ animationDelay: '0.2s' }}>
          <BancadaHero />
        </div>
      </div>
    </section>

    <SecaoViva id="oficinas" aria-labelledby="t-oficinas" className="scroll-mt-20 px-4 py-20 sm:px-8">
      <div className="mx-auto max-w-[1240px]">
        <TituloSecao id="t-oficinas" rotulo={`nº ${String(OFICINAS.length).padStart(2, '0')} · oficinas abertas`} titulo="Escolha a sua oficina." texto="Cada oficina tem página própria com roteiro, simuladores e material de apoio." />
        <Cascata className="mt-10 grid gap-6 lg:grid-cols-[repeat(auto-fit,minmax(480px,1fr))]">
          {OFICINAS.map((o, i) => (
            <CascataItem key={o.slug}>
              <article className="wb-panel wb-panel-hover group relative flex h-full flex-col overflow-hidden">
                <div className="quadro relative flex items-end justify-between gap-4 px-6 pb-6 pt-10 sm:px-8">
                  <span aria-hidden="true" className="absolute right-6 top-5 font-key text-[12px] text-white/60">oficina {String(i + 1).padStart(2, '0')}</span>
                  <div>
                    {o.subtitulo && <p className="font-key text-[12.5px]" style={{ color: o.cor }}>{o.subtitulo}</p>}
                    <h3 className="mt-1 text-[clamp(1.8rem,3.6vw,2.6rem)] font-extrabold leading-[1] tracking-[-0.035em]">{o.titulo}</h3>
                  </div>
                  <svg viewBox="0 0 60 60" className="h-16 w-16 shrink-0" aria-hidden="true">
                    {[0, 1, 2, 3].map((k) => <rect key={k} x={6 + k * 4} y={46 - k * 12} width={48 - k * 8} height="9" rx="4.5" fill={k % 2 ? '#fff' : o.cor} />)}
                  </svg>
                </div>
                <div className="flex flex-1 flex-col p-6 sm:p-8">
                  <p className="text-[16.5px] leading-relaxed text-wb-ink-2"><ComSiglas>{o.resumo}</ComSiglas></p>
                  <dl className="mt-6 grid gap-3 sm:grid-cols-3">
                    {[
                      [Clock, 'Duração', o.duracao],
                      [Users, 'Para quem', o.publico],
                      [Gift, 'Você leva', o.leva],
                    ].map(([Icone, l, v]) => {
                      const I = Icone as typeof Clock;
                      return (
                        <div key={l as string} className="rounded-xl bg-wb-bench p-3">
                          <dt className="flex items-center gap-1.5 text-[12px] font-semibold text-wb-ink-3"><I className="h-3.5 w-3.5" />{l as string}</dt>
                          <dd className="mt-1 text-[14.5px] font-bold leading-snug">{v as string}</dd>
                        </div>
                      );
                    })}
                  </dl>
                  <ul className="mt-6 flex flex-wrap gap-2">
                    {o.paginas.map((p) => (
                      <li key={p.to}>
                        <Link to={p.to} className="inline-flex h-9 items-center gap-1 rounded-full border-[1.5px] border-wb-ink px-3 text-[13px] font-semibold transition-colors hover:bg-wb-lime">
                          {p.rotulo} <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link to={`/${o.slug}`} className="wb-btn wb-btn-dark mt-8 h-13 self-start px-6 text-[16px]">
                    Abrir a oficina <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            </CascataItem>
          ))}
        </Cascata>
      </div>
    </SecaoViva>

    <SecaoViva id="como" aria-labelledby="t-como" className="scroll-mt-20 px-3 py-3">
      <div className="quadro rounded-[28px] px-4 py-20 sm:px-8">
        <div className="mx-auto max-w-[1240px]">
          <p className="rotulo !text-white/75"><span className="glifo text-wb-lime" aria-hidden="true" />como funcionam</p>
          <h2 id="t-como" className="mt-4 max-w-3xl text-[clamp(1.9rem,4vw,3rem)] font-extrabold leading-[1.04] tracking-[-0.03em]">
            <TituloPalavras texto="O mesmo jeito em todas as oficinas." />
          </h2>
          <Cascata className="mt-12 grid gap-px overflow-hidden rounded-[18px] border border-white/15 bg-white/15 md:grid-cols-2 lg:grid-cols-4">
            {PRINCIPIOS.map((p) => (
              <CascataItem key={p.n} className="bg-wb-ink p-6">
                <span className="font-key text-[13px] font-bold text-wb-lime">{p.n}</span>
                <p className="mt-6 text-[20px] font-bold leading-tight">{p.t}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-white/70"><ComSiglas>{p.d}</ComSiglas></p>
              </CascataItem>
            ))}
          </Cascata>
        </div>
      </div>
    </SecaoViva>

    <SecaoViva aria-labelledby="t-local" className="px-4 py-20 sm:px-8">
      <Revelar className="mx-auto grid max-w-[1240px] items-center gap-8 md:grid-cols-[1fr_auto]">
        <div>
          <Rotulo cor="var(--wb-green)">onde acontecem</Rotulo>
          <h2 id="t-local" className="mt-4 text-[clamp(1.7rem,3.4vw,2.6rem)] font-extrabold leading-[1.05] tracking-[-0.03em]">
            {SITE.local}, {SITE.instituicao}.
          </h2>
          <p className="mt-3 max-w-2xl text-[16.5px] text-wb-ink-2">Equipamentos de verdade, na bancada, com turmas pequenas.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a href={`mailto:${SITE.email}`} className="wb-btn wb-btn-primary h-13 px-6 text-[16px]">
            <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
            {SITE.email}
          </a>
          <a href={SITE.localSite} target="_blank" rel="noopener noreferrer" className="wb-btn h-13 bg-white px-6 text-[16px]">
            <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
            {SITE.localSite.replace(/^https?:\/\//, '')}
            <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </Revelar>
    </SecaoViva>
  </div>
);
