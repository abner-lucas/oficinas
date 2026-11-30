import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Check, Mail } from 'lucide-react';
import { Cascata, CascataItem, MeandroVivo, Revelar, SecaoViva, TituloPalavras } from '../components/motion';
import { Foto, Rotulo, TituloSecao } from '../components/ui';
import { ChaveiroSvg, IlustracaoEtapa, ImpressoraCoreXY } from '../components/ilustracoes';
import { APRENDIZADOS, CONTATO, CORES_PLA, ETAPAS, ICONES_TAG, PUBLICO, foto, type IconeTag } from '../data/oficina';

const FAIXA = ['.STL', '.3MF', 'paquímetro digital', 'camada 0,20 mm', 'PLA a 210 °C', 'giroide 15%', 'CoreXY', 'texto em relevo', 'mesa PEI', 'canetas 3D', 'primeira camada'];

const PERFIS = ['Estudante do IFPA Breves', 'Servidor(a) do IFPA', 'Estudante de escola pública', 'Comunidade externa'];

export const Apresentacao: React.FC = () => {
  const [nome, setNome] = useState('MARAJÓ');
  const [cor, setCor] = useState(CORES_PLA[0].hex);
  const [icone, setIcone] = useState<IconeTag>('glifo');

  return (
    <>
      <Hero />
      <Faixa />
      <ParaQuem />
      <Roteiro />
      <Leva nome={nome} setNome={setNome} cor={cor} setCor={setCor} icone={icone} setIcone={setIcone} />
      <Bancada />
      <Explorar />
      <Reservar nome={nome} />
    </>
  );
};

/* ------------------------------------------------------------------ */

const Hero: React.FC = () => (
  <section className="relative overflow-hidden px-4 pb-14 pt-28 sm:px-8 sm:pt-32">
    <div className="mx-auto grid max-w-[1240px] items-center gap-12 lg:grid-cols-[1.08fr_1fr]">
      <div className="min-w-0">
        <Rotulo>Oficina prática · aberta a estudantes, servidores e comunidade</Rotulo>
        <h1 className="mt-5 text-[clamp(2.5rem,6vw,4.6rem)] font-extrabold leading-[0.96] tracking-[-0.04em]">
          <TituloPalavras texto="Introdução à Impressão 3D:" />
          <span className="acento block">
            <TituloPalavras texto="do modelo pronto à peça na sua mão." inicio={4} />
          </span>
        </h1>
        <p className="wb-rise mt-6 max-w-[36rem] text-[18px] leading-relaxed text-wb-ink-2" style={{ animationDelay: '0.4s' }}>
          Você não precisa saber modelar em 3D. Na oficina você aprende onde baixar milhares de projetos prontos, confere as medidas com o paquímetro,
          prepara a peça e grava o seu nome direto no fatiador, e imprime nas impressoras do {CONTATO.lab}.
        </p>
        <dl className="wb-rise mt-8 grid max-w-[36rem] grid-cols-2 gap-px overflow-hidden rounded-2xl border border-wb-line bg-wb-line sm:grid-cols-4" style={{ animationDelay: '0.55s' }}>
          {[
            ['Zero', 'modelagem do zero'],
            ['.STL', 'modelos prontos'],
            ['CoreXY', 'impressão rápida'],
            ['1 peça', 'com seu nome'],
          ].map(([v, l]) => (
            <div key={l} className="bg-white px-4 py-3.5">
              <dt className="sr-only">{l}</dt>
              <dd className="font-key text-[19px] font-bold tracking-tight">{v}</dd>
              <dd className="text-[12.5px] text-wb-ink-3">{l}</dd>
            </div>
          ))}
        </dl>
        <div className="wb-rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: '0.7s' }}>
          <Link to="/oficinas/impressao-3d#reservar" className="wb-btn wb-btn-primary h-13 px-6 text-[16px]">
            Reservar minha vaga <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/oficinas/impressao-3d/fatiador" className="wb-btn wb-btn-dark h-13 px-6 text-[16px]">
            Treinar no fatiador <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="wb-rise relative min-w-0" style={{ animationDelay: '0.25s' }}>
        <div className="wb-grid-bg relative overflow-hidden rounded-[28px] border border-wb-line p-6 sm:p-8">
          <div className="wb-floor wb-floor-in" aria-hidden="true" />
          <ImpressoraCoreXY className="relative mx-auto w-full max-w-[440px]" />
          <p className="relative mt-3 text-center text-[13px] text-wb-ink-3">
            Numa CoreXY a mesa desce uma camada por vez e o cabeçote desenha cada fatia.
          </p>
        </div>
      </div>
    </div>
  </section>
);

const Faixa: React.FC = () => (
  <div className="relative overflow-hidden border-y border-wb-line bg-white py-4 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
    <div className="wb-marquee flex w-max gap-10">
      {[0, 1].map((copia) => (
        <ul key={copia} aria-hidden={copia === 1} className="flex shrink-0 gap-10">
          {FAIXA.map((t) => (
            <li key={t} className="flex items-center gap-3 whitespace-nowrap font-key text-[14px] font-semibold text-wb-ink-2">
              <span className="marajo-glifo text-wb-orange" aria-hidden="true" />
              {t}
            </li>
          ))}
        </ul>
      ))}
    </div>
  </div>
);

const ParaQuem: React.FC = () => (
  <SecaoViva aria-labelledby="t-para-quem" className="px-4 py-24 sm:px-8">
    <div className="mx-auto grid max-w-[1240px] gap-14 lg:grid-cols-2">
      <div>
        <TituloSecao id="t-para-quem" rotulo="Para quem é" titulo="Quem nunca imprimiu nada é exatamente quem deve vir." texto="A oficina dura cerca de duas horas, tudo na bancada, e não exige conhecimento prévio de modelagem ou programação." cor="var(--wb-green)" />
        <Cascata className="mt-8 grid gap-3">
          {PUBLICO.map((p, i) => (
            <CascataItem key={p.titulo} className="wb-panel wb-panel-hover flex gap-4 p-5">
              <span className="font-key text-[13px] font-bold text-wb-ink-3">0{i + 1}</span>
              <span>
                <span className="block text-[17px] font-bold">{p.titulo}</span>
                <span className="mt-1 block text-[15px] leading-relaxed text-wb-ink-2">{p.texto}</span>
              </span>
            </CascataItem>
          ))}
        </Cascata>
      </div>
      <div>
        <TituloSecao rotulo="O que você aprende" titulo="O caminho real de quem imprime todo dia." cor="var(--wb-blue)" />
        <Cascata as="ul" className="mt-8 divide-y divide-wb-line border-y border-wb-line">
          {APRENDIZADOS.map((a) => (
            <CascataItem as="li" key={a} className="flex items-start gap-4 py-4 text-[16px] leading-snug">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-wb-ink text-white">
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
              {a}
            </CascataItem>
          ))}
        </Cascata>
      </div>
    </div>
  </SecaoViva>
);

const Roteiro: React.FC = () => {
  const ref = useRef<HTMLOListElement>(null);
  const reduzir = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 70%', 'end 60%'] });
  const escala = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  return (
    <SecaoViva aria-labelledby="t-roteiro" className="px-3 py-3">
      <div className="relative overflow-hidden rounded-[32px] bg-wb-ink px-4 py-20 text-white sm:px-8">
        <div className="mx-auto max-w-[1240px]">
          <p className="rotulo !text-white/70"><span className="marajo-glifo text-wb-orange" aria-hidden="true" />Roteiro da oficina</p>
          <h2 id="t-roteiro" className="mt-4 max-w-3xl text-[clamp(1.9rem,4vw,3rem)] font-extrabold leading-[1.04] tracking-[-0.03em]">
            <TituloPalavras texto="Quatro etapas, da vitrine até o chaveiro pronto." />
          </h2>
          <ol ref={ref} className="relative mt-14 grid gap-6 pl-10 sm:pl-16">
            {/* trilho que se preenche com a rolagem */}
            <span aria-hidden="true" className="absolute bottom-0 left-[15px] top-0 w-[2px] bg-white/15 sm:left-[27px]" />
            <motion.span
              aria-hidden="true"
              className="absolute bottom-0 left-[15px] top-0 w-[2px] origin-top bg-wb-orange sm:left-[27px]"
              style={reduzir ? undefined : { scaleY: escala }}
            />
            {ETAPAS.map((e) => (
              <li key={e.n} className="relative">
                <span aria-hidden="true" className="absolute -left-10 top-6 grid h-8 w-8 place-items-center rounded-lg font-key text-[12px] font-bold text-wb-ink sm:-left-16 sm:h-14 sm:w-14 sm:text-[15px]" style={{ background: e.cor }}>
                  {e.n}
                </span>
                <Revelar>
                  <div className="grid gap-6 rounded-[22px] border border-white/10 bg-white/[0.04] p-6 sm:p-8 md:grid-cols-[1fr_200px]">
                    <div className="min-w-0">
                      <h3 className="text-[22px] font-bold tracking-tight sm:text-[26px]">{e.titulo}</h3>
                      <p className="mt-2 text-[16px] leading-relaxed text-white/75">{e.resumo}</p>
                      <ul className="mt-4 space-y-2">
                        {e.itens.map((it) => (
                          <li key={it} className="flex gap-3 text-[15px] leading-snug text-white/90">
                            <span className="marajo-glifo mt-1 h-2.5 w-2.5" style={{ color: e.cor }} aria-hidden="true" />
                            {it}
                          </li>
                        ))}
                      </ul>
                      {e.link && (
                        <Link to={e.link.to} className="mt-5 inline-flex items-center gap-2 text-[14.5px] font-semibold underline decoration-2 underline-offset-4" style={{ textDecorationColor: e.cor }}>
                          {e.link.texto} <ArrowUpRight className="h-4 w-4" />
                        </Link>
                      )}
                    </div>
                    <div className="hidden h-[130px] text-white/80 md:block">
                      <IlustracaoEtapa n={e.n} cor={e.cor} />
                    </div>
                  </div>
                </Revelar>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </SecaoViva>
  );
};

const Leva: React.FC<{
  nome: string;
  setNome: (v: string) => void;
  cor: string;
  setCor: (v: string) => void;
  icone: IconeTag;
  setIcone: (v: IconeTag) => void;
}> = ({ nome, setNome, cor, setCor, icone, setIcone }) => (
  <SecaoViva aria-labelledby="t-leva" className="px-4 py-24 sm:px-8">
    <div className="mx-auto grid max-w-[1240px] items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <TituloSecao
          id="t-leva"
          rotulo="O que você leva"
          titulo="Um chaveiro com o seu nome, impresso na hora."
          texto="A tag tem 50 × 22 mm e 3,2 mm de espessura, com o nome saltando 1 mm da superfície. Monte a sua aqui e depois treine o mesmo processo no simulador do fatiador."
          cor="var(--wb-purple)"
        />
        <div className="mt-8 space-y-6">
          <label className="block">
            <span className="text-[14px] font-semibold">Nome na peça <span className="font-normal text-wb-ink-3">(até 12 letras)</span></span>
            <input
              value={nome}
              maxLength={12}
              onChange={(e) => setNome(e.target.value.toUpperCase())}
              className="mt-2 h-12 w-full rounded-xl border border-wb-line bg-white px-4 font-key text-[18px] font-bold tracking-wide outline-none focus:border-wb-orange"
            />
          </label>
          <fieldset>
            <legend className="text-[14px] font-semibold">Cor do filamento PLA</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {CORES_PLA.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  aria-pressed={cor === c.hex}
                  onClick={() => setCor(c.hex)}
                  className={`flex h-11 items-center gap-2 rounded-xl border px-3 text-[14px] font-medium transition-colors ${cor === c.hex ? 'border-wb-ink bg-white' : 'border-wb-line bg-white/60 hover:border-wb-ink-3'}`}
                >
                  <span className="h-5 w-5 rounded-full" style={{ background: c.hex }} aria-hidden="true" />
                  {c.nome}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-[14px] font-semibold">Desenho ao lado do nome</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {ICONES_TAG.map((i) => (
                <button
                  key={i.id}
                  type="button"
                  aria-pressed={icone === i.id}
                  onClick={() => setIcone(i.id)}
                  className={`h-11 rounded-xl border px-4 text-[14px] font-medium transition-colors ${icone === i.id ? 'border-wb-ink bg-wb-ink text-white' : 'border-wb-line bg-white hover:border-wb-ink-3'}`}
                >
                  {i.nome}
                </button>
              ))}
            </div>
          </fieldset>
          <Link to={`/oficinas/impressao-3d/fatiador?texto=${encodeURIComponent(nome)}`} className="wb-btn wb-btn-dark h-12 px-5">
            Levar este nome para o simulador do fatiador <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
      <Revelar>
        <ChaveiroSvg texto={nome} cor={cor} icone={icone} className="w-full" />
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[
            ['tempo por peça', '≈ 4–5 min'],
            ['filamento', '≈ 4 g'],
            ['camadas', '16'],
          ].map(([l, v]) => (
            <div key={l} className="wb-panel px-2 py-3">
              <dt className="text-[12px] text-wb-ink-3">{l}</dt>
              <dd className="font-key text-[16px] font-bold">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-[12.5px] text-wb-ink-3">Valores estimados pelo simulador, com camada de 0,20 mm e 3 paredes.</p>
      </Revelar>
    </div>
  </SecaoViva>
);

const FOTOS = [
  { f: 'elegoo-centauri-carbon', l: 'Impressoras 3D ELEGOO Centauri Carbon (CoreXY)', a: 'Impressora 3D ELEGOO Centauri Carbon no laboratório' },
  { f: 'estacao-cad-slicer', l: 'Estação de fatiamento com monitor curvo', a: 'Monitor curvo mostrando o fatiador com peças vermelhas na mesa virtual' },
  { f: 'bancada-canetas-3d-acai', l: 'Mesa redonda com as canetas 3D', a: 'Mesa redonda com canetas 3D e filamentos coloridos sob painel do açaí' },
  { f: 'canoas-marajoaras-3d', l: 'Vitrine: canoas marajoaras impressas em 3D', a: 'Miniaturas de canoas marajoaras impressas em 3D' },
  { f: 'vitrine-3d', l: 'Vitrine com vaso, torre e medalhas', a: 'Prateleira com vaso cinza, torre laranja e medalhas impressas' },
  { f: 'elegoo-aberta', l: 'Por dentro da impressora: cabeçote e mesa', a: 'Impressora 3D com a porta aberta mostrando cabeçote e mesa' },
];

const Bancada: React.FC = () => (
  <SecaoViva aria-labelledby="t-bancada" className="px-4 py-24 sm:px-8">
    <div className="mx-auto max-w-[1240px]">
      <MeandroVivo className="mb-14 h-5 w-full text-wb-line" />
      <TituloSecao id="t-bancada" rotulo="A bancada real" titulo="As máquinas e as mesas que você vai usar no Campus Breves." cor="var(--wb-red)" />
      <Cascata className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        {FOTOS.map((p, i) => (
          <CascataItem key={p.f} className={i === 0 ? 'col-span-2 row-span-2 md:col-span-1' : ''}>
            <Foto src={foto(p.f)} legenda={p.l} alt={p.a} className={i === 0 ? 'aspect-[4/5] h-full' : 'aspect-[4/5]'} posicao="center 25%" />
          </CascataItem>
        ))}
      </Cascata>
    </div>
  </SecaoViva>
);

const PAGINAS = [
  { to: '/oficinas/impressao-3d/fatiador', t: 'Simulador de fatiador', d: 'Importe, deite, escale, grave o nome e veja camada por camada com estimativa de tempo e filamento.', cor: 'var(--wb-green)' },
  { to: '/oficinas/impressao-3d/modelagem', t: 'Modelagem 3D', d: 'Baixar, adaptar ou modelar do zero; formatos de arquivo, escala em milímetros e o que torna uma peça boa para imprimir.', cor: 'var(--wb-blue)' },
  { to: '/oficinas/impressao-3d/modelos', t: 'Onde achar modelos', d: 'MakerWorld, Printables, Thingiverse e Thangs, com termos de busca em inglês e checklist para iniciante.', cor: 'var(--wb-orange)' },
  { to: '/oficinas/impressao-3d/apoio', t: 'Material de apoio', d: 'Glossário e resumo de uma página para imprimir e levar para a bancada.', cor: 'var(--wb-purple)' },
];

const Explorar: React.FC = () => (
  <SecaoViva aria-labelledby="t-explorar" className="px-4 py-20 sm:px-8">
    <div className="mx-auto max-w-[1240px]">
      <TituloSecao id="t-explorar" rotulo="Antes e depois da oficina" titulo="Pratique no navegador o que vai fazer na bancada." />
      <Cascata className="mt-10 grid gap-4 md:grid-cols-2">
        {PAGINAS.map((p, i) => (
          <CascataItem key={p.to}>
            <Link to={p.to} className="group relative flex h-full flex-col overflow-hidden rounded-[22px] border border-wb-line bg-white p-6 transition-[transform,border-color] duration-500 ease-out-soft hover:-translate-y-1 hover:border-wb-ink sm:p-8">
              <span className="font-key text-[12px] font-bold text-wb-ink-3">0{i + 2}</span>
              <span className="mt-2 text-[24px] font-extrabold tracking-tight">{p.t}</span>
              <span className="mt-2 flex-1 text-[15.5px] leading-relaxed text-wb-ink-2">{p.d}</span>
              <span className="mt-6 inline-flex items-center gap-2 text-[14.5px] font-bold">
                Abrir
                <span className="grid h-9 w-9 place-items-center rounded-full text-wb-ink transition-transform duration-500 ease-out-soft group-hover:-rotate-45" style={{ background: p.cor }}>
                  <ArrowRight className="h-4 w-4" />
                </span>
              </span>
            </Link>
          </CascataItem>
        ))}
      </Cascata>
    </div>
  </SecaoViva>
);

const Reservar: React.FC<{ nome: string }> = ({ nome }) => {
  const [dados, setDados] = useState({ pessoa: '', perfil: PERFIS[0], chaveiro: '' });
  const textoChaveiro = dados.chaveiro || nome;
  const corpo = [
    'Olá! Quero reservar uma vaga na Oficina de Introdução à Impressão 3D.',
    '',
    `Nome: ${dados.pessoa}`,
    `Perfil: ${dados.perfil}`,
    `Texto do meu chaveiro: ${textoChaveiro}`,
    '',
    'Fico no aguardo das próximas datas.',
  ].join('\n');
  const mailto = `mailto:${CONTATO.email}?subject=${encodeURIComponent('Reserva — Oficina de Impressão 3D')}&body=${encodeURIComponent(corpo)}`;

  return (
    <SecaoViva id="reservar" aria-labelledby="t-reservar" className="scroll-mt-20 px-3 pb-16 pt-3">
      <div className="relative overflow-hidden rounded-[32px] bg-wb-orange px-4 py-16 text-wb-ink sm:px-8 sm:py-20">
        <div className="halftone pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-[1240px] gap-10 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <p className="rotulo !text-wb-ink"><span className="marajo-glifo text-wb-ink" aria-hidden="true" />Reserve sua vaga</p>
            <h2 id="t-reservar" className="mt-4 text-[clamp(2rem,4.6vw,3.4rem)] font-extrabold leading-[1] tracking-[-0.035em]">
              <TituloPalavras texto="Garanta o seu lugar na próxima turma." />
            </h2>
            <p className="mt-5 max-w-[30rem] text-[17px] leading-relaxed">
              As vagas são limitadas pelo número de máquinas. Preencha e envie o pedido para o e-mail do laboratório; a equipe responde com as datas das próximas turmas.
            </p>
            <p className="mt-6 text-[15px] font-semibold">
              <a href={`mailto:${CONTATO.email}`} className="underline underline-offset-4">{CONTATO.email}</a>
              {' · '}
              <a href={CONTATO.site} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">makermarajo.com</a>
            </p>
          </div>
          <form
            className="rounded-[22px] bg-white p-6 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.5)] sm:p-8"
            onSubmit={(e) => {
              e.preventDefault();
              location.href = mailto;
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="text-[14px] font-semibold">Nome completo</span>
                <input required value={dados.pessoa} onChange={(e) => setDados({ ...dados, pessoa: e.target.value })} autoComplete="name" className="mt-1.5 h-12 w-full rounded-xl border border-wb-line px-4 outline-none focus:border-wb-orange" />
              </label>
              <label className="block">
                <span className="text-[14px] font-semibold">Perfil</span>
                <select value={dados.perfil} onChange={(e) => setDados({ ...dados, perfil: e.target.value })} className="mt-1.5 h-12 w-full rounded-xl border border-wb-line bg-white px-3 outline-none focus:border-wb-orange">
                  {PERFIS.map((p) => <option key={p}>{p}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-[14px] font-semibold">Texto do chaveiro</span>
                <input maxLength={12} value={textoChaveiro} onChange={(e) => setDados({ ...dados, chaveiro: e.target.value.toUpperCase() })} className="mt-1.5 h-12 w-full rounded-xl border border-wb-line px-4 font-key font-bold outline-none focus:border-wb-orange" />
              </label>
            </div>
            <button type="submit" className="wb-btn wb-btn-dark mt-6 h-13 w-full text-[16px]">
              <Mail className="h-4 w-4" /> Enviar pedido de reserva
            </button>
            <p className="mt-3 text-[12.5px] text-wb-ink-3">Abre o seu aplicativo de e-mail com a mensagem pronta. Nada é enviado sem você confirmar.</p>
          </form>
        </div>
      </div>
    </SecaoViva>
  );
};
