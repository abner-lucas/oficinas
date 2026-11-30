import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Clock, Gift, Users } from 'lucide-react';
import { Cascata, CascataItem, Revelar, SecaoViva, TituloPalavras } from '../components/motion';
import { Rotulo, TituloSecao } from '../components/ui';
import { OFICINAS, SITE } from '../data/site';

const PRINCIPIOS = [
  { n: '01', t: 'Mão na massa desde o começo', d: 'A explicação vem junto com a prática, na bancada. Pouco slide, muita peça na mão.' },
  { n: '02', t: 'Sem pré-requisito', d: 'Cada oficina parte do zero e mostra o caminho mais curto até um resultado real.' },
  { n: '03', t: 'Você leva algo pronto', d: 'Toda oficina termina com uma peça, um projeto ou um arquivo que é seu.' },
  { n: '04', t: 'Material para continuar', d: 'Simuladores, guias e resumos ficam online para praticar antes e depois.' },
];

/** Bancada ilustrada: a pilha de camadas cresce e as oficinas viram "peças" sobre ela */
const BancadaHero: React.FC = () => (
  <div className="relative mx-auto aspect-[5/4] w-full max-w-[520px]">
    <svg viewBox="0 0 500 400" className="absolute inset-0 h-full w-full" role="img" aria-label="Ilustração: camadas coloridas empilhadas formando uma peça sobre a bancada">
      <rect x="20" y="330" width="460" height="18" rx="9" className="tinta" />
      <rect x="60" y="348" width="14" height="40" className="tinta" />
      <rect x="426" y="348" width="14" height="40" className="tinta" />
      {[
        ['#D4FF3A', 70, 360],
        ['#FF5A36', 90, 320],
        ['#2563EB', 110, 280],
        ['var(--wb-ink)', 130, 240],
        ['#F5B700', 150, 200],
        ['#FF5A36', 175, 150],
        ['#D4FF3A', 200, 100],
      ].map(([c, x, w], i) => (
        <rect
          key={i}
          x={x as number}
          y={300 - i * 34}
          width={w as number}
          height="28"
          rx="14"
          stroke="#11161D"
          strokeWidth="2"
          className="camada-svg"
          style={{ fill: c as string, animationDelay: `${0.25 + i * 0.22}s`, animationDuration: '0.7s' }}
        />
      ))}
      {/* bico desenhando a última camada */}
      <g className="cabecote" style={{ animationDuration: '2.4s' }}>
        <path d="M196 40h44v26l-10 12h-24l-10-12z" fill="#fff" stroke="#11161D" strokeWidth="2" />
        <path d="M212 78h12l-6 10z" fill="#11161D" />
      </g>
    </svg>
    <span className="flutua absolute right-0 top-[6%] rounded-full border-[1.5px] border-wb-ink bg-white px-3 py-1.5 font-key text-[12px] font-bold shadow-[3px_3px_0_var(--wb-ink)]" style={{ ['--giro' as string]: '6deg' }}>
      aprender fazendo
    </span>
    <span className="flutua absolute left-0 top-[38%] rounded-full border-[1.5px] border-wb-ink bg-wb-lime px-3 py-1.5 font-key text-[12px] font-bold shadow-[3px_3px_0_var(--wb-ink)]" style={{ ['--giro' as string]: '-5deg', animationDelay: '-2s' }}>
      camada por camada
    </span>
  </div>
);

export const Inicio: React.FC = () => (
  <>
    <section className="relative overflow-hidden px-4 pb-16 pt-28 sm:px-8 sm:pt-32">
      <div className="mx-auto grid max-w-[1240px] items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div className="min-w-0">
          <Rotulo>{SITE.professor.toLowerCase()} · {SITE.instituicao.toLowerCase()}</Rotulo>
          <h1 className="mt-5 text-[clamp(2.8rem,7vw,5.6rem)] font-extrabold leading-[0.95] tracking-[-0.03em]">
            <TituloPalavras texto="Oficinas para" />{' '}
            <span className="acento"><TituloPalavras texto="aprender fazendo." inicio={2} /></span>
          </h1>
          <p className="wb-rise mt-7 max-w-[34rem] text-[18.5px] leading-relaxed text-wb-ink-2" style={{ animationDelay: '0.4s' }}>
            Encontros curtos e práticos de tecnologia, abertos a estudantes, servidores e comunidade. Você chega sem saber e sai com algo feito por você, e o material continua aqui.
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
        <Cascata className="mt-10 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          {OFICINAS.map((o, i) => (
            <CascataItem key={o.slug}>
              <article className="wb-panel wb-panel-hover group relative flex h-full flex-col overflow-hidden">
                <div className="quadro relative flex items-end justify-between gap-4 px-6 pb-6 pt-10 sm:px-8">
                  <span aria-hidden="true" className="absolute right-6 top-5 font-key text-[12px] text-white/60">oficina {String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <p className="font-key text-[12.5px]" style={{ color: o.cor }}>{o.subtitulo}</p>
                    <h3 className="mt-1 text-[clamp(1.8rem,3.6vw,2.6rem)] font-extrabold leading-[1] tracking-[-0.035em]">{o.titulo}</h3>
                  </div>
                  <svg viewBox="0 0 60 60" className="h-16 w-16 shrink-0" aria-hidden="true">
                    {[0, 1, 2, 3].map((k) => <rect key={k} x={6 + k * 4} y={46 - k * 12} width={48 - k * 8} height="9" rx="4.5" fill={k % 2 ? '#fff' : o.cor} />)}
                  </svg>
                </div>
                <div className="flex flex-1 flex-col p-6 sm:p-8">
                  <p className="text-[16.5px] leading-relaxed text-wb-ink-2">{o.resumo}</p>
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
          <CascataItem>
            <div className="flex h-full min-h-[260px] flex-col justify-between rounded-[14px] border-[1.5px] border-dashed border-wb-ink-3 p-6 sm:p-8">
              <div>
                <p className="rotulo"><span className="glifo text-wb-ink-3" aria-hidden="true" />próxima oficina</p>
                <p className="mt-4 text-[26px] font-extrabold leading-tight tracking-tight text-wb-ink-2">Novas oficinas entram aqui.</p>
                <p className="mt-2 text-[15px] text-wb-ink-3">Quer sugerir um tema ou levar uma oficina para a sua turma?</p>
              </div>
              <a href={`mailto:${SITE.email}?subject=${encodeURIComponent('Sugestão de oficina')}`} className="wb-btn mt-6 h-12 self-start bg-white px-5">
                Sugerir uma oficina <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </CascataItem>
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
                <p className="mt-2 text-[15px] leading-relaxed text-white/70">{p.d}</p>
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
          <p className="mt-3 max-w-2xl text-[16.5px] text-wb-ink-2">Equipamentos de verdade, na bancada, com turmas pequenas. Quer levar uma oficina para a sua turma? Fale por e-mail.</p>
        </div>
        <a href={`mailto:${SITE.email}`} className="wb-btn wb-btn-primary h-13 px-6 text-[16px]">{SITE.email}</a>
      </Revelar>
    </SecaoViva>
  </>
);
