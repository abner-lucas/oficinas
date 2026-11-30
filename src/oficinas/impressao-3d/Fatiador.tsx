import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { AlertTriangle, Check, Download, FileUp, RotateCcw, RotateCw } from 'lucide-react';
import { Cena, MESA } from './componentes/fatiador/Cena';
import { CorteCamada, type Padrao } from './componentes/fatiador/CorteCamada';
import { MODELOS, gerarModelo, gerarTexto, limparTexto, malhaDeStl, type ModeloId } from './componentes/fatiador/modelos';
import { balancos, caixa, contornos, normalDeitar, area, volume } from './lib/malha';
import { estimar, formatarTempo } from './lib/estimativa';
import { CabecalhoPagina, Dica, ProximaPagina, TituloSecao } from '../../components/ui';
import { Cascata, CascataItem, SecaoViva } from '../../components/motion';
import { CORES_PLA, FATIADORES } from './dados';

type Aba = 'peca' | 'nome' | 'impressao' | 'previa';
const ABAS: { id: Aba; nome: string; tecla: string }[] = [
  { id: 'peca', nome: 'Peça', tecla: 'M' },
  { id: 'nome', nome: 'Nome', tecla: 'T' },
  { id: 'impressao', nome: 'Impressão', tecla: 'P' },
  { id: 'previa', nome: 'Prévia', tecla: 'V' },
];
const CAMADAS = [0.12, 0.16, 0.2, 0.28];

const DICAS: Record<string, string> = {
  inicio: 'Escolha uma peça de exemplo ou abra um .STL seu. Repare: ela chega em pé, do jeito que muitos arquivos baixados chegam.',
  deitar: 'Deitar na face plana (F) encosta a maior face reta na mesa. Mais contato = peça firme, sem suporte e com primeira camada boa.',
  girar: 'Girar 90° muda qual lado fica para baixo. Procure a posição em que nada fique "no ar".',
  escala: 'Escalar (S) muda todas as medidas juntas. Confira o tamanho em mm: 100% é o tamanho que o autor desenhou.',
  mover: 'Mover (M) só muda o lugar na mesa. Mantenha a peça dentro da moldura laranja.',
  texto: 'O texto vira uma peça em cima da peça: as letras sobem o valor do relevo. Letras com menos de 5 mm de altura perdem detalhe.',
  camada: 'Camada fina (0,12) = superfície mais lisa e muito mais tempo. Camada grossa (0,28) = rápida, com degraus visíveis.',
  paredes: 'Paredes são os contornos de cada camada. É onde está a resistência: 3 paredes servem para quase tudo.',
  preenchimento: 'O preenchimento é a estrutura de dentro. 15% já segura um chaveiro; acima de 40% gasta muito e ganha pouco.',
  padrao: 'Giroide é forte em todas as direções e imprime suave. Grade é clássico. Linhas é o mais rápido.',
  suportes: 'Suportes seguram o que fica no ar (vermelho). Gastam filamento, deixam marcas e precisam ser arrancados depois.',
  previa: 'Arraste as camadas e veja a peça sendo construída de baixo para cima: o que o bico vai desenhar em cada fatia.',
};

/** Aplica rotação + escala, apoia na mesa (z = 0) e centraliza em (x, y) */
function posicionar(base: Float32Array, q: THREE.Quaternion, escala: number, x: number, y: number) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(), q, new THREE.Vector3(escala, escala, escala));
  const e = m.elements;
  const out = new Float32Array(base.length);
  for (let i = 0; i < base.length; i += 3) {
    const a = base[i], b = base[i + 1], c = base[i + 2];
    out[i] = e[0] * a + e[4] * b + e[8] * c;
    out[i + 1] = e[1] * a + e[5] * b + e[9] * c;
    out[i + 2] = e[2] * a + e[6] * b + e[10] * c;
  }
  const bb = caixa(out);
  const dx = x - (bb.min[0] + bb.max[0]) / 2, dy = y - (bb.min[1] + bb.max[1]) / 2, dz = -bb.min[2];
  for (let i = 0; i < out.length; i += 3) {
    out[i] += dx;
    out[i + 1] += dy;
    out[i + 2] += dz;
  }
  return out;
}

/** Para cada triângulo em balanço, um prisma até a mesa (suporte simplificado) */
function prismasSuporte(p: Float32Array, idx: number[]) {
  const out: number[] = [];
  for (const t of idx) {
    const v = [0, 1, 2].map((k) => [p[t * 9 + k * 3], p[t * 9 + k * 3 + 1], p[t * 9 + k * 3 + 2]]);
    for (let k = 0; k < 3; k++) {
      const a = v[k], b = v[(k + 1) % 3];
      out.push(a[0], a[1], a[2], b[0], b[1], b[2], b[0], b[1], 0, a[0], a[1], a[2], b[0], b[1], 0, a[0], a[1], 0);
    }
  }
  return new Float32Array(out);
}

function soTriangulos(p: Float32Array, idx: number[]) {
  const out = new Float32Array(idx.length * 9);
  idx.forEach((t, i) => out.set(p.subarray(t * 9, t * 9 + 9), i * 9));
  return out;
}

export default function Fatiador() {
  const [params] = useSearchParams();
  const [modelo, setModelo] = useState<ModeloId>('chaveiro');
  const [arquivo, setArquivo] = useState<{ nome: string; malha: Float32Array } | null>(null);
  const [q, setQ] = useState(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(...MODELOS[0].inicial)));
  const [escala, setEscala] = useState(100);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [texto, setTexto] = useState(() => (params.get('texto') ?? '').slice(0, 14));
  const [letra, setLetra] = useState(8);
  const [relevo, setRelevo] = useState(1);
  const [textoX, setTextoX] = useState(MODELOS[0].textoX);
  const [cor, setCor] = useState(CORES_PLA[0].hex);
  const [h, setH] = useState(0.2);
  const [paredes, setParedes] = useState(3);
  const [preench, setPreench] = useState(15);
  const [padrao, setPadrao] = useState<Padrao>('giroide');
  const [suportes, setSuportes] = useState(false);
  const [camadaVista, setCamadaVista] = useState<number | null>(null);
  const [aba, setAba] = useState<Aba>('peca');
  const [dica, setDica] = useState('inicio');
  const [feito, setFeito] = useState<Record<string, boolean>>({});
  const [erro, setErro] = useState('');
  const arquivoRef = useRef<HTMLInputElement>(null);

  const marcar = (passo: string, d = passo) => {
    setDica(d);
    setFeito((f) => (f[passo] ? f : { ...f, [passo]: true }));
  };

  const base = useMemo(() => (modelo === 'arquivo' && arquivo ? arquivo.malha : gerarModelo(modelo === 'arquivo' ? 'chaveiro' : modelo)), [modelo, arquivo]);
  const peca = useMemo(() => posicionar(base, q, escala / 100, pos.x, pos.y), [base, q, escala, pos]);
  const bbPeca = useMemo(() => caixa(peca), [peca]);

  const malhaTexto = useMemo(() => {
    const t = gerarTexto(texto, letra, relevo);
    if (!t) return null;
    const cx = (bbPeca.min[0] + bbPeca.max[0]) / 2 + textoX, cy = (bbPeca.min[1] + bbPeca.max[1]) / 2, z = bbPeca.max[2] - 0.01;
    for (let i = 0; i < t.length; i += 3) {
      t[i] += cx;
      t[i + 1] += cy;
      t[i + 2] += z;
    }
    return t;
  }, [texto, letra, relevo, textoX, bbPeca]);

  const malha = useMemo(() => {
    if (!malhaTexto) return peca;
    const m = new Float32Array(peca.length + malhaTexto.length);
    m.set(peca);
    m.set(malhaTexto, peca.length);
    return m;
  }, [peca, malhaTexto]);

  const bb = useMemo(() => caixa(malha), [malha]);
  const bal = useMemo(() => balancos(peca), [peca]);
  const geo = useMemo(() => ({ volume: volume(malha), area: area(malha), altura: bb.max[2], volumeSobBalancos: bal.volumeAbaixo }), [malha, bb, bal]);
  const est = estimar(geo, { alturaCamada: h, paredes, preenchimento: preench / 100, suportes });
  const deitada = useMemo(() => {
    const n = normalDeitar(peca);
    return n[2] < -0.999;
  }, [peca]);

  const camadaAtual = camadaVista === null ? est.camadas : Math.min(camadaVista, est.camadas);
  const zCorte = camadaVista === null ? null : camadaAtual * h;
  const zContorno = (camadaAtual - 0.5) * h;
  const linhasCorte = useMemo(() => contornos(malha, zContorno), [malha, zContorno]);
  const solidas = Math.ceil(0.8 / h);
  const camadaSolida = camadaAtual <= solidas || camadaAtual > est.camadas - solidas;

  const balancoVis = useMemo(() => (bal.triangulos.length ? soTriangulos(peca, bal.triangulos) : null), [peca, bal]);
  const suporteVis = useMemo(() => (suportes && bal.triangulos.length ? prismasSuporte(peca, bal.triangulos) : null), [suportes, peca, bal]);
  const foraDaMesa = bb.min[0] < -MESA / 2 || bb.max[0] > MESA / 2 || bb.min[1] < -MESA / 2 || bb.max[1] > MESA / 2 || bb.max[2] > MESA;
  const temBalanco = bal.areaProjetada > 1;

  const trocarModelo = (id: ModeloId) => {
    const m = MODELOS.find((x) => x.id === id);
    setModelo(id);
    setQ(new THREE.Quaternion().setFromEuler(new THREE.Euler(...(m?.inicial ?? [0, 0, 0]))));
    setEscala(100);
    setPos({ x: 0, y: 0 });
    setTextoX(m?.textoX ?? 0);
    setCamadaVista(null);
    marcar('importar', 'inicio');
  };

  const girar = (eixo: 'x' | 'y' | 'z', sinal: 1 | -1) => {
    const r = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(eixo === 'x' ? 1 : 0, eixo === 'y' ? 1 : 0, eixo === 'z' ? 1 : 0), (sinal * Math.PI) / 2);
    setQ((v) => r.multiply(v.clone()));
    marcar('girar');
  };

  const deitar = () => {
    // normal calculada na peça já girada: leva essa face para baixo
    const n = normalDeitar(peca);
    const r = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...n), new THREE.Vector3(0, 0, -1));
    setQ((v) => r.multiply(v.clone()).normalize());
    marcar('deitar');
  };

  const abrirStl = async (f: File) => {
    setErro('');
    try {
      const g = new STLLoader().parse(await f.arrayBuffer());
      const n = g.getAttribute('position').count / 3;
      if (n > 400000) throw new Error('arquivo grande demais para o navegador (mais de 400 mil triângulos)');
      const m = malhaDeStl(g);
      // Peças maiores que a mesa chegam reduzidas para caber
      const bbm = caixa(m);
      const maior = Math.max(...bbm.max.map((v, i) => v - bbm.min[i]));
      setArquivo({ nome: f.name, malha: m });
      setModelo('arquivo');
      setQ(new THREE.Quaternion());
      setEscala(maior > 220 ? Math.floor((220 / maior) * 100) : 100);
      setPos({ x: 0, y: 0 });
      setTextoX(0);
      setCamadaVista(null);
      marcar('importar', 'inicio');
    } catch (e) {
      setErro(`Não consegui abrir esse arquivo: ${(e as Error).message}. Use um .STL.`);
    }
  };

  const exportar = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(malha, 3));
    const dados = new STLExporter().parse(new THREE.Mesh(g), { binary: true }) as DataView;
    const url = URL.createObjectURL(new Blob([dados.buffer as ArrayBuffer], { type: 'model/stl' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${limparTexto(texto).trim().toLowerCase().replace(/\s+/g, '-') || 'minha-peca'}.stl`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Atalhos do fatiador: F deita; M/T/P/V trocam de painel
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(alvo.tagName)) return;
      const k = e.key.toUpperCase();
      if (k === 'F') deitar();
      const a = ABAS.find((x) => x.tecla === k);
      if (a) setAba(a.id);
      if (k === 'S') {
        setAba('peca');
        document.getElementById('ctl-escala')?.focus();
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  const PASSOS = [
    ['importar', 'Importar'],
    ['deitar', 'Deitar (F)'],
    ['escala', 'Escalar (S)'],
    ['texto', 'Nome em relevo'],
    ['parametros', 'Ajustes'],
    ['previa', 'Prévia'],
  ];
  const dims = [0, 1, 2].map((i) => (bb.max[i] - bb.min[i]).toFixed(1).replace('.', ','));

  return (
    <>
      <CabecalhoPagina
        rotulo="Simulador de fatiador"
        titulo="Prepare a peça como no fatiador de verdade."
        texto={
          <>
            Os mesmos passos que você vai fazer no OrcaSlicer ou no ElegooSlicer da bancada: deitar, escalar, gravar o nome, ajustar camada, paredes,
            preenchimento e suportes, e conferir camada por camada. Os números são estimativas para comparar escolhas.
          </>
        }
        cor="var(--wb-green)"
      />

      <section aria-label="Simulador" className="px-3 pb-10 sm:px-6">
        <div className="mx-auto max-w-[1400px] overflow-hidden rounded-[22px] border-[1.5px] border-wb-ink bg-white shadow-[6px_6px_0_var(--wb-ink)]">
          {/* barra de passos */}
          <ol className="flex flex-wrap gap-2 border-b border-wb-line bg-wb-bench px-4 py-3" aria-label="Seu progresso">
            {PASSOS.map(([id, nome], i) => (
              <li key={id} className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-semibold ${feito[id] || (id === 'deitar' && deitada && feito.importar) ? 'bg-wb-ink text-wb-canvas' : 'bg-white text-wb-ink-3'}`}>
                {feito[id] ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <span className="font-key text-[11px]">{i + 1}</span>}
                {nome}
              </li>
            ))}
          </ol>

          <div className="grid lg:grid-cols-[1fr_380px]">
            {/* Vista 3D */}
            <div className="relative h-[52vh] min-h-[360px] lg:h-[640px]">
              <Cena malha={malha} balanco={temBalanco ? balancoVis : null} suporte={suporteVis} zCorte={zCorte} contornos={linhasCorte} cor={cor} foraDaMesa={foraDaMesa} />
              <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-2">
                <span className="rounded-lg bg-black/70 px-2.5 py-1 font-key text-[12px] text-white">{dims[0]} × {dims[1]} × {dims[2]} mm</span>
                {temBalanco && (
                  <span className="rounded-lg bg-wb-red px-2.5 py-1 text-[12px] font-semibold text-white">
                    {suportes ? 'Balanços com suporte' : 'Partes no ar: precisa de suporte ou deitar'}
                  </span>
                )}
                {foraDaMesa && <span className="rounded-lg bg-wb-red px-2.5 py-1 text-[12px] font-semibold text-white">Fora da mesa</span>}
              </div>
              <p className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-black/70 px-2.5 py-1 text-[12px] text-white">Arraste para girar · role ou pince para aproximar</p>
            </div>

            {/* Painel lateral */}
            <div className="flex min-w-0 flex-col border-t border-wb-line lg:border-l lg:border-t-0">
              <div role="tablist" aria-label="Ferramentas" className="grid grid-cols-4 border-b border-wb-line">
                {ABAS.map((a) => (
                  <button
                    key={a.id}
                    role="tab"
                    id={`aba-${a.id}`}
                    aria-selected={aba === a.id}
                    aria-controls={`painel-${a.id}`}
                    onClick={() => setAba(a.id)}
                    onKeyDown={(e) => {
                      const i = ABAS.findIndex((x) => x.id === a.id);
                      if (e.key === 'ArrowRight') { setAba(ABAS[(i + 1) % 4].id); document.getElementById(`aba-${ABAS[(i + 1) % 4].id}`)?.focus(); }
                      if (e.key === 'ArrowLeft') { setAba(ABAS[(i + 3) % 4].id); document.getElementById(`aba-${ABAS[(i + 3) % 4].id}`)?.focus(); }
                    }}
                    tabIndex={aba === a.id ? 0 : -1}
                    className={`relative h-12 text-[14px] font-semibold transition-colors ${aba === a.id ? 'text-wb-ink' : 'text-wb-ink-3 hover:text-wb-ink'}`}
                  >
                    {a.nome} <span className="font-key text-[10px] text-wb-ink-3">{a.tecla}</span>
                    {aba === a.id && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-wb-orange" />}
                  </button>
                ))}
              </div>

              <div id={`painel-${aba}`} role="tabpanel" aria-labelledby={`aba-${aba}`} className="flex-1 space-y-5 overflow-y-auto p-5 lg:max-h-[520px]">
                {aba === 'peca' && (
                  <>
                    <Grupo titulo="Importar">
                      <div className="grid gap-2">
                        {MODELOS.map((m) => (
                          <button key={m.id} type="button" aria-pressed={modelo === m.id} onClick={() => trocarModelo(m.id)} className={`rounded-xl border p-3 text-left transition-colors ${modelo === m.id ? 'border-wb-ink bg-wb-bench' : 'border-wb-line hover:border-wb-ink-3'}`}>
                            <span className="block text-[14.5px] font-bold">{m.nome}</span>
                            <span className="block text-[12.5px] leading-snug text-wb-ink-3">{m.desc}</span>
                          </button>
                        ))}
                        <button type="button" onClick={() => arquivoRef.current?.click()} className={`flex items-center gap-2 rounded-xl border border-dashed p-3 text-left text-[14px] font-semibold ${modelo === 'arquivo' ? 'border-wb-ink bg-wb-bench' : 'border-wb-ink-3'}`}>
                          <FileUp className="h-4 w-4" /> {arquivo ? `Seu arquivo: ${arquivo.nome}` : 'Abrir um .STL do computador'}
                        </button>
                        <input ref={arquivoRef} type="file" accept=".stl" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => e.target.files?.[0] && abrirStl(e.target.files[0])} />
                        {erro && <p role="alert" className="text-[13px] text-wb-red">{erro}</p>}
                        <p className="text-[12px] text-wb-ink-3">O arquivo é aberto só no seu navegador, nada é enviado.</p>
                      </div>
                    </Grupo>
                    <Grupo titulo="Girar e deitar">
                      <button type="button" onClick={deitar} className={`wb-btn h-11 w-full ${deitada ? 'border border-wb-line bg-white text-wb-ink' : 'wb-btn-primary'}`}>
                        {deitada ? <Check className="h-4 w-4" /> : null} Deitar na face plana <span className="font-key text-[11px]">F</span>
                      </button>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        {(['x', 'y', 'z'] as const).map((e) => (
                          <div key={e} className="flex overflow-hidden rounded-lg border border-wb-line">
                            <button type="button" aria-label={`Girar -90° em ${e.toUpperCase()}`} onClick={() => girar(e, -1)} className="grid h-10 flex-1 place-items-center hover:bg-wb-bench"><RotateCcw className="h-4 w-4" /></button>
                            <span className="grid w-6 place-items-center font-key text-[12px] font-bold">{e.toUpperCase()}</span>
                            <button type="button" aria-label={`Girar +90° em ${e.toUpperCase()}`} onClick={() => girar(e, 1)} className="grid h-10 flex-1 place-items-center hover:bg-wb-bench"><RotateCw className="h-4 w-4" /></button>
                          </div>
                        ))}
                      </div>
                    </Grupo>
                    <Grupo titulo="Escalar">
                      <Faixa id="ctl-escala" rotulo="Tamanho" valor={`${escala}%`} min={25} max={300} step={5} v={escala} on={(v) => { setEscala(v); marcar('escala'); }} />
                      <p className="font-key text-[12.5px] text-wb-ink-2">{dims[0]} × {dims[1]} × {dims[2]} mm</p>
                    </Grupo>
                    <Grupo titulo="Mover">
                      <Faixa rotulo="X" valor={`${pos.x} mm`} min={-110} max={110} step={1} v={pos.x} on={(v) => { setPos({ ...pos, x: v }); setDica('mover'); }} />
                      <Faixa rotulo="Y" valor={`${pos.y} mm`} min={-110} max={110} step={1} v={pos.y} on={(v) => { setPos({ ...pos, y: v }); setDica('mover'); }} />
                    </Grupo>
                  </>
                )}

                {aba === 'nome' && (
                  <>
                    <Grupo titulo="Adicionar texto em relevo">
                      <p className="text-[13px] leading-snug text-wb-ink-2">No fatiador real: botão direito na peça → <b>Adicionar peça</b> → <b>Texto</b>.</p>
                      <input
                        value={texto}
                        maxLength={14}
                        placeholder="Digite seu nome"
                        aria-label="Texto em relevo"
                        onChange={(e) => { setTexto(e.target.value.toUpperCase()); marcar('texto'); }}
                        className="mt-2 h-12 w-full rounded-xl border border-wb-line px-4 font-key text-[17px] font-bold outline-none focus:border-wb-orange"
                      />
                      {texto !== limparTexto(texto) && <p className="mt-1 text-[12px] text-wb-ink-3">Acentos são removidos no simulador (a fonte 3D usada aqui não tem). No fatiador real eles funcionam.</p>}
                    </Grupo>
                    <Faixa rotulo="Altura das letras" valor={`${letra} mm`} min={3} max={20} step={0.5} v={letra} on={(v) => { setLetra(v); marcar('texto'); }} />
                    <Faixa rotulo="Relevo (quanto sobe)" valor={`${relevo.toFixed(1)} mm`} min={0.4} max={3} step={0.2} v={relevo} on={(v) => { setRelevo(v); marcar('texto'); }} />
                    <Faixa rotulo="Posição do texto (X)" valor={`${textoX} mm`} min={-40} max={40} step={1} v={textoX} on={(v) => { setTextoX(v); marcar('texto'); }} />
                    <Grupo titulo="Cor do filamento">
                      <div className="flex gap-2">
                        {CORES_PLA.map((c) => (
                          <button key={c.hex} type="button" aria-label={c.nome} aria-pressed={cor === c.hex} onClick={() => setCor(c.hex)} className={`h-10 w-10 rounded-full border-4 ${cor === c.hex ? 'border-wb-ink' : 'border-white'}`} style={{ background: c.hex, boxShadow: '0 0 0 1px var(--wb-line)' }} />
                        ))}
                      </div>
                    </Grupo>
                  </>
                )}

                {aba === 'impressao' && (
                  <>
                    <Grupo titulo="Altura de camada">
                      <div className="grid grid-cols-4 gap-2">
                        {CAMADAS.map((c) => (
                          <button key={c} type="button" aria-pressed={h === c} onClick={() => { setH(c); marcar('parametros', 'camada'); }} className={`h-11 rounded-lg border font-key text-[13px] font-bold ${h === c ? 'border-wb-ink bg-wb-ink text-wb-canvas' : 'border-wb-line hover:border-wb-ink-3'}`}>
                            {c.toFixed(2)}
                          </button>
                        ))}
                      </div>
                    </Grupo>
                    <Faixa rotulo="Paredes (perímetros)" valor={`${paredes}`} min={1} max={6} step={1} v={paredes} on={(v) => { setParedes(v); marcar('parametros', 'paredes'); }} />
                    <Faixa rotulo="Preenchimento" valor={`${preench}%`} min={0} max={100} step={5} v={preench} on={(v) => { setPreench(v); marcar('parametros', 'preenchimento'); }} />
                    <Grupo titulo="Padrão do preenchimento">
                      <div className="grid grid-cols-3 gap-2">
                        {(['giroide', 'grade', 'linhas'] as Padrao[]).map((p) => (
                          <button key={p} type="button" aria-pressed={padrao === p} onClick={() => { setPadrao(p); marcar('parametros', 'padrao'); }} className={`h-10 rounded-lg border text-[13.5px] font-semibold capitalize ${padrao === p ? 'border-wb-ink bg-wb-ink text-wb-canvas' : 'border-wb-line hover:border-wb-ink-3'}`}>
                            {p === 'giroide' ? 'Giroide' : p}
                          </button>
                        ))}
                      </div>
                    </Grupo>
                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-wb-line p-3">
                      <span>
                        <span className="block text-[14.5px] font-bold">Suportes</span>
                        <span className="block text-[12.5px] text-wb-ink-3">{temBalanco ? 'Esta posição tem partes no ar.' : 'Nada no ar nesta posição.'}</span>
                      </span>
                      <input type="checkbox" checked={suportes} onChange={(e) => { setSuportes(e.target.checked); marcar('parametros', 'suportes'); }} className="h-6 w-6 accent-[#1E8E3E]" />
                    </label>
                  </>
                )}

                {aba === 'previa' && (
                  <>
                    <Faixa
                      rotulo="Camada"
                      valor={`${camadaAtual} / ${est.camadas} · ${(camadaAtual * h).toFixed(2)} mm`}
                      min={1}
                      max={est.camadas}
                      step={1}
                      v={camadaAtual}
                      on={(v) => { setCamadaVista(v); marcar('previa'); }}
                    />
                    <div className="flex gap-2">
                      <button type="button" className="wb-btn h-10 flex-1 border border-wb-line" onClick={() => { setCamadaVista(1); marcar('previa'); }}>Primeira camada</button>
                      <button type="button" className="wb-btn h-10 flex-1 border border-wb-line" onClick={() => setCamadaVista(null)}>Peça inteira</button>
                    </div>
                    <div className="h-[260px]">
                      <CorteCamada contornos={linhasCorte} caixa={bb} paredes={paredes} preenchimento={preench / 100} padrao={padrao} camada={camadaAtual} total={est.camadas} solida={camadaSolida} />
                    </div>
                    <p className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-wb-ink-2">
                      <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-wb-orange" />parede externa</span>
                      <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-[#c75a2a]" />paredes internas</span>
                      <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-wb-yellow" />preenchimento</span>
                    </p>
                  </>
                )}
              </div>

              <div className="border-t border-wb-line p-5" aria-live="polite">
                <Dica titulo="O que isso muda">{DICAS[dica]}</Dica>
              </div>
            </div>
          </div>

          {/* Estimativas */}
          <div className="grid grid-cols-2 gap-px border-t border-wb-line bg-wb-line sm:grid-cols-3 lg:grid-cols-6">
            {[
              ['Tempo', formatarTempo(est.minutos)],
              ['Filamento', `${est.gramas.toFixed(1).replace('.', ',')} g`],
              ['Comprimento', `${est.metros.toFixed(2).replace('.', ',')} m`],
              ['Camadas', `${est.camadas}`],
              ['Suporte', suportes && temBalanco ? `${((est.suporte / 1000) * 1.24).toFixed(1).replace('.', ',')} g` : '—'],
              ['Bandeja com 5', formatarTempo(est.minutos * 5 - (est.camadas * 2.5 * 4) / 60)],
            ].map(([l, v]) => (
              <div key={l} className="bg-white px-4 py-3.5">
                <p className="text-[12px] text-wb-ink-3">{l}</p>
                <p className="font-key text-[18px] font-bold">{v}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-wb-line bg-wb-bench px-4 py-3">
            <p className="flex items-center gap-2 text-[12.5px] text-wb-ink-3">
              <AlertTriangle className="h-4 w-4 shrink-0" /> Estimativa didática. O fatiador real calcula o caminho exato do bico.
            </p>
            <button type="button" onClick={exportar} className="wb-btn wb-btn-dark h-10 px-4 text-[14px]">
              <Download className="h-4 w-4" /> Baixar .STL com o nome
            </button>
          </div>
        </div>
      </section>

      <SecaoViva aria-labelledby="t-ajustes" className="px-4 py-20 sm:px-8">
        <div className="mx-auto max-w-[1240px]">
          <TituloSecao id="t-ajustes" rotulo="Os quatro ajustes que mais importam" titulo="Mexa em um de cada vez e observe tempo e filamento." cor="var(--wb-green)" />
          <Cascata className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              ['Altura de camada', '0,20 mm', 'Equilíbrio entre acabamento e tempo. Use 0,12 para miniaturas e 0,28 para peças grandes e simples.'],
              ['Paredes', '3 perímetros', 'Resistência vem das paredes, não do preenchimento. Peças que vão sofrer força: 4 ou 5.'],
              ['Preenchimento', '15% giroide', 'Decorativo: 10–15%. Funcional: 25–40%. Acima disso o ganho é pequeno.'],
              ['Suportes', 'só se precisar', 'Antes de ligar, tente girar ou deitar a peça. Suporte gasta filamento e deixa marca.'],
            ].map(([t, v, d]) => (
              <CascataItem key={t} className="wb-panel p-5">
                <p className="text-[13px] text-wb-ink-3">{t}</p>
                <p className="mt-1 font-key text-[20px] font-bold">{v}</p>
                <p className="mt-3 text-[14.5px] leading-relaxed text-wb-ink-2">{d}</p>
              </CascataItem>
            ))}
          </Cascata>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {FATIADORES.map((f) => (
              <a key={f.nome} href={f.url} target="_blank" rel="noopener noreferrer" className="wb-panel wb-panel-hover flex items-center justify-between gap-4 p-5">
                <span>
                  <span className="block text-[18px] font-bold">Baixar o {f.nome}</span>
                  <span className="block text-[14px] text-wb-ink-2">{f.texto}</span>
                </span>
                <Download className="h-5 w-5 shrink-0 text-[color:var(--wb-orange-ink)]" />
              </a>
            ))}
          </div>
        </div>
      </SecaoViva>

      <ProximaPagina atual="/impressao-3d/fatiador" />
    </>
  );
}

const Grupo: React.FC<{ titulo: string; children: React.ReactNode }> = ({ titulo, children }) => (
  <div>
    <p className="mb-2 text-[12.5px] font-bold text-wb-ink-3">{titulo}</p>
    {children}
  </div>
);

const Faixa: React.FC<{ id?: string; rotulo: string; valor: string; min: number; max: number; step: number; v: number; on: (v: number) => void }> = ({ id, rotulo, valor, min, max, step, v, on }) => (
  <label className="block">
    <span className="flex items-baseline justify-between gap-2 text-[14px] font-semibold">
      {rotulo}
      <span className="font-key text-[13px] text-wb-ink-2">{valor}</span>
    </span>
    <input id={id} type="range" className="faixa" min={min} max={max} step={step} value={v} onChange={(e) => on(Number(e.target.value))} />
  </label>
);
