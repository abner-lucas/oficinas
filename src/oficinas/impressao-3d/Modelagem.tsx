import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CabecalhoPagina, Dica, ProximaPagina, TituloSecao } from '../../components/ui';
import { Cascata, CascataItem, Revelar, SecaoViva } from '../../components/motion';
import { FERRAMENTAS, FORMATOS } from './dados';
import { ComSiglas, Sigla } from '../../components/Sigla';

const MONO = "'JetBrains Mono Variable', ui-monospace, monospace";

export default function Modelagem() {
  return (
    <>
      <CabecalhoPagina
        rotulo="Modelagem 3D"
        titulo="Baixar, adaptar ou modelar do zero?"
        texto="Toda peça impressa começa num arquivo 3D. Nesta página você entende de onde ele vem, quais formatos existem, como pensar em milímetros e o que faz uma peça ser fácil ou difícil de imprimir."
        lateral={<MalhaViva />}
        cor="var(--wb-blue)"
      />
      <Caminhos />
      <Formatos />
      <Escala />
      <BoaParaImprimir />
      <Ferramentas />
      <ProximaPagina atual="/impressao-3d/modelagem" />
    </>
  );
}

/** Chaveiro em malha de triângulos se desenhando: é assim que um .STL descreve a forma */
const MalhaViva: React.FC = () => {
  const cols = 10, rows = 4, w = 30, hh = 30, ox = 30, oy = 40;
  const linhas: string[] = [];
  for (let r = 0; r <= rows; r++) linhas.push(`M${ox} ${oy + r * hh}H${ox + cols * w}`);
  for (let c = 0; c <= cols; c++) linhas.push(`M${ox + c * w} ${oy}V${oy + rows * hh}`);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) linhas.push(`M${ox + c * w} ${oy + r * hh}L${ox + (c + 1) * w} ${oy + (r + 1) * hh}`);
  return (
    <div className="mesa-mm overflow-hidden rounded-[26px] p-4 text-wb-blue">
      <svg viewBox="0 0 360 220" className="w-full" role="img" aria-label="Uma placa desenhada como malha de triângulos, como num arquivo STL">
        {linhas.map((d, i) => (
          <path key={i} d={d} pathLength={1} fill="none" stroke="currentColor" strokeWidth={1.2} className="traco" style={{ animationDelay: `${0.2 + i * 0.012}s` }} />
        ))}
        <circle cx={ox + 30} cy={oy + 60} r="14" fill="#1d2120" stroke="#FF6B35" strokeWidth="2" />
        <text x="30" y="205" fontFamily={MONO} fontSize="11" fill="#9aa39e">solid chaveiro · 80 triângulos · facet normal 0 0 1</text>
      </svg>
    </div>
  );
};

const CAMINHOS = [
  { t: 'Baixar pronto', esf: 1, cor: 'var(--wb-green)', q: 'Quando já existe algo parecido com o que você precisa.', ex: 'Chaveiros, suportes, organizadores, brinquedos articulados.', fazer: 'Buscar, conferir, fatiar e imprimir. É o caminho desta oficina.' },
  { t: 'Adaptar', esf: 2, cor: 'var(--wb-orange)', q: 'Quando o modelo existe, mas falta um detalhe: o nome, um furo, outra medida.', ex: 'Gravar nome no fatiador, escalar, cortar ao meio, juntar duas peças.', fazer: 'Muita coisa dá para fazer no próprio fatiador; o resto no Tinkercad.' },
  { t: 'Modelar do zero', esf: 3, cor: 'var(--wb-purple)', q: 'Quando a peça é única: uma peça de reposição, um encaixe com medida exata.', ex: 'Tampa de um aparelho, peça de robô, protótipo de projeto.', fazer: 'Medir com paquímetro, desenhar no CAD, exportar STL e testar.' },
];

const Caminhos: React.FC = () => (
  <SecaoViva aria-labelledby="t-caminhos" className="px-4 py-20 sm:px-8">
    <div className="mx-auto max-w-[1240px]">
      <TituloSecao id="t-caminhos" rotulo="Três caminhos" titulo="Você não precisa começar pelo mais difícil." texto="A maioria das peças úteis já foi desenhada por alguém. Modelar do zero é um passo seguinte, não um pré-requisito." cor="var(--wb-blue)" />
      <Cascata className="mt-10 grid gap-4 lg:grid-cols-3">
        {CAMINHOS.map((c, i) => (
          <CascataItem key={c.t} className="wb-panel flex flex-col p-6">
            <div className="flex items-center justify-between">
              <span className="font-key text-[12px] font-bold text-wb-ink-3">0{i + 1}</span>
              <span className="flex gap-1" aria-label={`Esforço ${c.esf} de 3`}>
                {[1, 2, 3].map((n) => <span key={n} className="h-2 w-7 rounded-full" style={{ background: n <= c.esf ? c.cor : 'var(--wb-line)' }} />)}
              </span>
            </div>
            <h3 className="mt-4 text-[24px] font-extrabold tracking-tight">{c.t}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-wb-ink-2"><ComSiglas>{c.q}</ComSiglas></p>
            <dl className="mt-5 space-y-3 border-t border-wb-line pt-4 text-[14.5px]">
              <div><dt className="font-bold">Exemplos</dt><dd className="text-wb-ink-2"><ComSiglas>{c.ex}</ComSiglas></dd></div>
              <div><dt className="font-bold">Como fazer</dt><dd className="text-wb-ink-2"><ComSiglas>{c.fazer}</ComSiglas></dd></div>
            </dl>
          </CascataItem>
        ))}
      </Cascata>
    </div>
  </SecaoViva>
);

const Formatos: React.FC = () => (
  <SecaoViva aria-labelledby="t-formatos" className="px-3 py-3">
    <div className="quadro rounded-[28px] px-4 py-20 text-white sm:px-8">
      <div className="mx-auto max-w-[1240px]">
        <p className="rotulo !text-white/75"><span className="glifo text-wb-blue" aria-hidden="true" />Formatos de arquivo</p>
        <h2 id="t-formatos" className="mt-4 max-w-3xl text-[clamp(1.9rem,4vw,3rem)] font-extrabold leading-[1.04] tracking-[-0.03em]">Do arquivo 3D ao arquivo da máquina.</h2>
        <Cascata as="ul" className="mt-10 divide-y divide-white/10 border-y border-white/10">
          {FORMATOS.map((f) => (
            <CascataItem as="li" key={f.ext} className="grid gap-2 py-5 md:grid-cols-[150px_1fr_1fr] md:items-baseline md:gap-8">
              <span className="font-key text-[26px] font-bold" style={{ color: f.cor }}><Sigla s={f.ext.replace('.', '').replace('GCODE', 'G-code').replace(/^gcode$/, 'G-code')}>{f.ext}</Sigla></span>
              <span className="text-[16px] leading-relaxed text-white/90"><ComSiglas>{f.o}</ComSiglas></span>
              <span className="text-[14.5px] text-white/60"><ComSiglas>{f.quando}</ComSiglas></span>
            </CascataItem>
          ))}
        </Cascata>
        <p className="mt-6 max-w-2xl text-[15px] text-white/70">Fluxo: <span className="font-key text-white">.<Sigla s="STEP" /> / Tinkercad → .<Sigla s="STL" /> ou .<Sigla s="3MF" /> → fatiador → <Sigla s="G-code">.gcode</Sigla> → impressora</span></p>
      </div>
    </div>
  </SecaoViva>
);

const OBJETOS = [
  { nome: 'Moeda de R$ 1', mm: 27, forma: 'circulo' },
  { nome: 'Tampa de garrafa PET', mm: 30, forma: 'tampa' },
  { nome: 'Chaveiro da oficina', mm: 50, forma: 'tag' },
  { nome: 'Cartão de banco', mm: 85.6, forma: 'cartao' },
  { nome: 'Palito de picolé', mm: 114, forma: 'palito' },
] as const;

/** Paquímetro digital: cursor móvel, régua em mm e objeto entre as orelhas */
const Paquimetro: React.FC<{ mm: number; objeto: (typeof OBJETOS)[number] | null }> = ({ mm, objeto }) => {
  const K = 3.2, x0 = 60; // px por mm
  const xm = x0 + mm * K;
  const certo = objeto && Math.abs(objeto.mm - mm) <= 0.5;
  return (
    <svg viewBox="0 0 560 250" className="w-full" role="img" aria-label={`Paquímetro aberto em ${mm.toFixed(2)} milímetros${objeto ? `, medindo ${objeto.nome}` : ''}`}>
      {/* régua principal */}
      <rect x="40" y="60" width="510" height="34" rx="4" fill="#d7dad8" stroke="#9aa39e" />
      {Array.from({ length: 151 }, (_, i) => (
        <line key={i} x1={x0 + i * K} y1="60" x2={x0 + i * K} y2={i % 10 === 0 ? 78 : i % 5 === 0 ? 72 : 67} stroke="#3F4743" strokeWidth={i % 10 === 0 ? 1.2 : 0.7} />
      ))}
      {Array.from({ length: 16 }, (_, i) => (
        <text key={i} x={x0 + i * 10 * K} y="90" fontSize="8" textAnchor="middle" fontFamily={MONO} fill="#3F4743">{i * 10}</text>
      ))}
      {/* orelha fixa */}
      <path d={`M40 60 H${x0} V180 L${x0 - 8} 200 H40 Z`} fill="#b9bfbc" stroke="#7d8682" />
      <path d={`M${x0 - 6} 60 V30 H${x0} V60`} fill="#b9bfbc" stroke="#7d8682" />
      {/* objeto */}
      {objeto && (
        <g>
          {objeto.forma === 'circulo' && <circle cx={x0 + (objeto.mm * K) / 2} cy="150" r={(objeto.mm * K) / 2} fill="#EAB308" stroke="#a17c06" />}
          {objeto.forma === 'tampa' && <rect x={x0} y={150 - 14} width={objeto.mm * K} height="40" rx="6" fill="#0088CC" />}
          {objeto.forma === 'tag' && <rect x={x0} y="128" width={objeto.mm * K} height={22 * K * 0.7} rx="12" fill="#FF6B35" />}
          {objeto.forma === 'cartao' && <rect x={x0} y="118" width={objeto.mm * K} height="60" rx="6" fill="#6D358A" />}
          {objeto.forma === 'palito' && <rect x={x0} y="142" width={objeto.mm * K} height="18" rx="9" fill="#d9b98a" />}
        </g>
      )}
      {/* cursor móvel */}
      <g style={{ transform: `translateX(${xm - x0}px)`, transition: 'transform .25s cubic-bezier(.16,1,.3,1)' }}>
        <rect x={x0 - 6} y="52" width="120" height="50" rx="6" fill="#2a2f2d" />
        <rect x={x0 + 22} y="60" width="80" height="26" rx="3" fill={certo ? '#1E8E3E' : '#a8c3a0'} />
        <text x={x0 + 96} y="79" textAnchor="end" fontSize="15" fontWeight="700" fontFamily={MONO} fill="#141816">{mm.toFixed(2)}</text>
        <text x={x0 + 26} y="98" fontSize="7" fontFamily={MONO} fill="#d7dad8">mm</text>
        <path d={`M${x0} 102 V180 L${x0 + 8} 200 H${x0 + 22} V102 Z`} fill="#b9bfbc" stroke="#7d8682" />
        <path d={`M${x0} 52 V30 H${x0 + 6} V52`} fill="#b9bfbc" stroke="#7d8682" />
      </g>
      <text x="40" y="235" fontSize="12" fontFamily={MONO} fill={certo ? '#1E8E3E' : '#6A736E'}>
        {objeto ? (certo ? `✓ ${objeto.nome}: ${objeto.mm} mm` : `Ajuste até as orelhas encostarem no objeto`) : 'Escolha um objeto para medir'}
      </text>
    </svg>
  );
};

const Escala: React.FC = () => {
  const [mm, setMm] = useState(50);
  const [obj, setObj] = useState<(typeof OBJETOS)[number] | null>(OBJETOS[2]);
  return (
    <SecaoViva aria-labelledby="t-escala" className="px-4 py-24 sm:px-8">
      <div className="mx-auto grid max-w-[1240px] items-center gap-12 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <TituloSecao id="t-escala" rotulo="Escala em milímetros" titulo="Na impressão 3D tudo é medido em mm." texto="O fatiador entende 1 unidade como 1 milímetro. Uma peça de 50 mm cabe na palma da mão; 500 mm não cabe na impressora. Antes de imprimir, compare o tamanho com algo que você conhece." cor="var(--wb-yellow)" />
          <ul className="mt-6 space-y-2 text-[15px] text-wb-ink-2">
            <li><b className="text-wb-ink">10 mm = 1 cm.</b> Uma régua escolar mostra 300 mm.</li>
            <li><b className="text-wb-ink">Paquímetro</b> mede com precisão de 0,01 mm: diâmetro de furos, espessuras, encaixes.</li>
            <li><b className="text-wb-ink">Arquivo enorme ou minúsculo?</b> Ele pode ter sido desenhado em polegadas (multiplique por 25,4) ou em metros.</li>
          </ul>
        </div>
        <Revelar className="tema-claro wb-panel p-4 sm:p-6">
          <Paquimetro mm={mm} objeto={obj} />
          <label className="mt-2 block">
            <span className="flex justify-between text-[14px] font-semibold">Abrir o paquímetro <span className="font-key text-wb-ink-2">{mm.toFixed(1)} mm</span></span>
            <input type="range" className="faixa" min={10} max={120} step={0.5} value={mm} onChange={(e) => setMm(Number(e.target.value))} />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            {OBJETOS.map((o) => (
              <button key={o.nome} type="button" aria-pressed={obj?.nome === o.nome} onClick={() => setObj(o)} className={`h-10 rounded-lg border px-3 text-[13.5px] font-semibold ${obj?.nome === o.nome ? 'border-wb-ink bg-wb-ink text-wb-canvas' : 'border-wb-line hover:border-wb-ink-3'}`}>
                {o.nome}
              </button>
            ))}
          </div>
        </Revelar>
      </div>
    </SecaoViva>
  );
};

/** Camadas empilhadas com deslocamento: até ~45° cada camada apoia na de baixo */
const Balanco: React.FC<{ ang: number }> = ({ ang }) => {
  const n = 12, lh = 14, lw = 120;
  const passo = Math.tan((ang * Math.PI) / 180) * lh;
  const ok = ang <= 45;
  return (
    <svg viewBox="0 0 400 230" className="w-full" role="img" aria-label={`Parede inclinada a ${ang} graus: ${ok ? 'imprime sem suporte' : 'camadas ficam no ar e caem'}`}>
      <rect x="0" y="200" width="400" height="12" fill="#c4b49a" />
      {Array.from({ length: n }, (_, i) => {
        const x = 60 + i * passo;
        const sem = i > 0 && passo > lh * 1.0; // apoio < metade da linha
        const queda = sem && !ok ? Math.min(10, (passo - lh) * 0.4) * (i / n) : 0;
        return (
          <rect key={i} x={x} y={200 - (i + 1) * lh + queda} width={lw} height={lh - 2} rx="6" fill={sem && !ok ? '#DC2626' : '#FF6B35'} opacity={0.75 + (i % 2) * 0.25} />
        );
      })}
      <path d={`M60 200 L${60 + Math.sin((ang * Math.PI) / 180) * 170} ${200 - Math.cos((ang * Math.PI) / 180) * 170}`} stroke="#141816" strokeDasharray="4 4" />
      <path d="M60 200 V40" stroke="#6A736E" strokeDasharray="2 4" />
      <text x="70" y="30" fontSize="14" fontFamily={MONO} fill={ok ? '#1E8E3E' : '#DC2626'}>{ang}° {ok ? '· sem suporte' : '· precisa de suporte'}</text>
    </svg>
  );
};

const Espessura: React.FC<{ mm: number }> = ({ mm }) => {
  const linhas = mm / 0.42;
  const inteiras = Math.floor(linhas + 0.05);
  const K = 40;
  return (
    <svg viewBox="0 0 400 140" className="w-full" role="img" aria-label={`Parede de ${mm} mm: cabem ${inteiras} linhas de 0,42 mm`}>
      <rect x="20" y="30" width={mm * K} height="80" fill="#e6e2da" stroke="#6A736E" strokeDasharray="4 3" />
      {Array.from({ length: inteiras }, (_, i) => (
        <rect key={i} x={20 + i * 0.42 * K + 1} y="30" width={0.42 * K - 2} height="80" rx="7" fill={inteiras < 2 ? '#DC2626' : '#FF6B35'} />
      ))}
      <text x="20" y="130" fontSize="12" fontFamily={MONO} fill="#3F4743">{mm.toFixed(1)} mm → {inteiras} linha(s) de 0,42 mm {inteiras < 2 ? '· frágil ou some' : inteiras < 3 ? '· aceitável' : '· firme'}</text>
    </svg>
  );
};

const BoaParaImprimir: React.FC = () => {
  const [ang, setAng] = useState(35);
  const [esp, setEsp] = useState(1.2);
  return (
    <SecaoViva aria-labelledby="t-boa" className="px-4 py-20 sm:px-8">
      <div className="mx-auto max-w-[1240px]">
        <TituloSecao id="t-boa" rotulo="Peça boa para imprimir" titulo="Base plana, balanços até 45° e paredes de pelo menos 1,2 mm." cor="var(--wb-red)" />
        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          <Revelar className="tema-claro wb-panel p-5 sm:p-6">
            <h3 className="text-[20px] font-bold">Balanços (overhang)</h3>
            <p className="mt-1 text-[15px] text-wb-ink-2">Cada camada precisa se apoiar na de baixo. Incline a parede e veja quando ela começa a cair.</p>
            <Balanco ang={ang} />
            <label className="block">
              <span className="flex justify-between text-[14px] font-semibold">Inclinação a partir da vertical <span className="font-key text-wb-ink-2">{ang}°</span></span>
              <input type="range" className="faixa" min={0} max={75} value={ang} onChange={(e) => setAng(Number(e.target.value))} />
            </label>
          </Revelar>
          <Revelar className="tema-claro wb-panel p-5 sm:p-6" atraso={0.08}>
            <h3 className="text-[20px] font-bold">Espessura mínima</h3>
            <p className="mt-1 text-[15px] text-wb-ink-2">O bico de 0,4 mm faz linhas de ~0,42 mm. Uma parede precisa caber em pelo menos duas linhas.</p>
            <Espessura mm={esp} />
            <label className="block">
              <span className="flex justify-between text-[14px] font-semibold">Espessura da parede <span className="font-key text-wb-ink-2">{esp.toFixed(1)} mm</span></span>
              <input type="range" className="faixa" min={0.4} max={2.6} step={0.1} value={esp} onChange={(e) => setEsp(Number(e.target.value))} />
            </label>
          </Revelar>
        </div>
        <Cascata className="mt-4 grid gap-4 md:grid-cols-3">
          {[
            ['Base plana', 'A maior face reta vai na mesa. Peça redonda ou pontuda embaixo precisa de borda (brim) ou suporte.'],
            ['Pontes', 'Um trecho reto entre dois apoios imprime no ar se for curto (até ~10 mm).'],
            ['Folgas de encaixe', 'Peças que se encaixam precisam de 0,2 a 0,3 mm de folga, senão não entram.'],
          ].map(([t, d]) => (
            <CascataItem key={t}><Dica titulo={t} cor="var(--wb-red)">{d}</Dica></CascataItem>
          ))}
        </Cascata>
      </div>
    </SecaoViva>
  );
};

const Ferramentas: React.FC = () => (
  <SecaoViva aria-labelledby="t-ferr" className="px-4 pb-20 pt-6 sm:px-8">
    <div className="mx-auto max-w-[1240px]">
      <TituloSecao id="t-ferr" rotulo="Ferramentas gratuitas" titulo="Para quando quiser desenhar a sua própria peça." cor="var(--wb-purple)" />
      <Cascata as="ul" className="mt-10 grid gap-3 md:grid-cols-2">
        {FERRAMENTAS.map((f) => (
          <CascataItem as="li" key={f.nome}>
            <a href={f.url} target="_blank" rel="noopener noreferrer" className="wb-panel wb-panel-hover group flex h-full items-start justify-between gap-4 p-5">
              <span>
                <span className="text-[12px] font-semibold text-wb-ink-3">{f.nivel}</span>
                <span className="block text-[19px] font-bold">{f.nome}</span>
                <span className="mt-1 block text-[14.5px] text-wb-ink-2"><ComSiglas>{f.texto}</ComSiglas></span>
              </span>
              <ArrowUpRight className="h-5 w-5 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </CascataItem>
        ))}
      </Cascata>
    </div>
  </SecaoViva>
);
