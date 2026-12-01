import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import {
  AlertTriangle, Box, Check, ChevronDown, ChevronLeft, ChevronRight, Download, Layers,
  Disc3, LayoutGrid, Move, Printer, RotateCcw, RotateCw, Scaling, Type, Upload, X,
} from 'lucide-react';
import { Cena, MESA } from './componentes/fatiador/Cena';
import { CORES_LINHA, CorteCamada, type Padrao } from './componentes/fatiador/CorteCamada';
import { MODELOS, gerarModelo, gerarTexto, limparTexto, malhaDeStl, type ModeloId } from './componentes/fatiador/modelos';
import { area, balancos, caixa, contornos, normalDeitar, volume } from './lib/malha';
import { estimar, formatarTempo } from './lib/estimativa';
import { CabecalhoPagina, Dica, ProximaPagina, TituloSecao } from '../../components/ui';
import { Cascata, CascataItem, SecaoViva } from '../../components/motion';
import { CORES_PLA, FATIADORES } from './dados';
import { ComSiglas } from '../../components/Sigla';

/* ------------------------------------------------------------------
   Referências tiradas do ElegooSlicer 1.3 instalado no laboratório:
   rótulos em pt-BR do próprio programa e perfis da Centauri Carbon 0.4.
------------------------------------------------------------------- */
type Preset = { nome: string; h: number; paredes: number; topo: number; base: number; preench: number };
const PRESETS: Preset[] = [
  { nome: '0.12mm Fine @Elegoo CC 0.4 nozzle', h: 0.12, paredes: 3, topo: 5, base: 3, preench: 15 },
  { nome: '0.16mm Optimal @Elegoo CC 0.4 nozzle', h: 0.16, paredes: 2, topo: 5, base: 3, preench: 15 },
  { nome: '0.20mm Standard @Elegoo CC 0.4 nozzle', h: 0.2, paredes: 2, topo: 5, base: 3, preench: 15 },
  { nome: '0.20mm Strength @Elegoo CC 0.4 nozzle', h: 0.2, paredes: 6, topo: 6, base: 5, preench: 20 },
  { nome: '0.24mm Draft @Elegoo CC 0.4 nozzle', h: 0.24, paredes: 2, topo: 5, base: 3, preench: 15 },
  { nome: '0.28mm Extra Draft @Elegoo CC 0.4 nozzle', h: 0.28, paredes: 2, topo: 5, base: 3, preench: 15 },
];
const PADRAO_PRESET = 2;
const PADROES: { id: Padrao; nome: string }[] = [
  { id: 'zigue', nome: 'Zigue-Zague' },
  { id: 'grade', nome: 'Grade' },
  { id: 'giroide', nome: 'Giroide' },
];

type Ferramenta = 'mover' | 'rotacionar' | 'escala' | 'texto' | null;
type AbaProc = 'qualidade' | 'resistencia' | 'suporte' | 'outros';
const ABAS_PROC: { id: AbaProc; nome: string }[] = [
  { id: 'qualidade', nome: 'Qualidade' },
  { id: 'resistencia', nome: 'Resistência' },
  { id: 'suporte', nome: 'Suporte' },
  { id: 'outros', nome: 'Outros' },
];

/** Passo a passo da oficina: cada passo aponta para um controle real da tela */
type Passo = { id: string; titulo: string; texto: string; alvo: string };
const PASSOS: Passo[] = [
  { id: 'importar', alvo: 'btn-importar', titulo: 'Importar a peça', texto: 'Na aba Preparar, clique em Importar (Ctrl+I) ou arraste o arquivo .STL/.3MF para a mesa. Aqui, escolha uma das peças de exemplo ou abra um .STL seu.' },
  { id: 'impressora', alvo: 'sec-impressora', titulo: 'Conferir impressora e filamento', texto: 'No painel da esquerda, confira: Impressora “Elegoo Centauri Carbon 0.4 nozzle” e Filamento “Elegoo PLA”. Imprimir com o perfil de outra máquina dá errado.' },
  { id: 'deitar', alvo: 'btn-deitar', titulo: 'Apoiar face à superfície (F)', texto: 'A peça chegou em pé. Use Apoiar face à superfície (tecla F) para encostar a maior face reta na mesa.' },
  { id: 'escala', alvo: 'btn-escala', titulo: 'Conferir o tamanho (S)', texto: 'Abra Escala (tecla S) e confira as medidas em mm. 100% é o tamanho que o autor desenhou.' },
  { id: 'texto', alvo: 'btn-texto', titulo: 'Gravar o nome em relevo (T)', texto: 'Use Texto (tecla T) ou clique com o botão direito na peça → Adicionar Peça → Texto. Digite o nome e ajuste Altura e Profundidade.' },
  { id: 'processo', alvo: 'sec-processo', titulo: 'Escolher a predefinição do Processo', texto: 'Em Processo, a predefinição “0.20mm Standard” serve para quase tudo. Para peça mais forte, “0.20mm Strength”; para mais detalhe, “0.12mm Fine”.' },
  { id: 'resistencia', alvo: 'aba-resistencia', titulo: 'Resistência: perímetros e preenchimento', texto: 'Na aba Resistência ficam Perímetros e Densidade do preenchimento. O chaveiro fica ótimo com o padrão (2 perímetros, 15%).' },
  { id: 'suporte', alvo: 'aba-suporte', titulo: 'Suporte só se precisar', texto: 'Na aba Suporte, deixe “Ativar suporte” desligado se nada aparece em vermelho na peça. Se precisar, use Normal (automático) ou Árvore (automático).' },
  { id: 'fatiar', alvo: 'btn-fatiar', titulo: 'Fatiar Mesa', texto: 'Clique em Fatiar Mesa (canto superior direito). O programa calcula as camadas e abre a Pré-visualizar.' },
  { id: 'previa', alvo: 'slider-camadas', titulo: 'Conferir camada por camada', texto: 'Arraste o controle de camadas à direita. Olhe a 1ª camada e confira o tempo e o filamento no resumo.' },
  { id: 'enviar', alvo: 'btn-fatiar-menu', titulo: 'Mandar para a impressora', texto: 'No laboratório: Imprimir mesa envia pela rede para a Centauri Carbon (aba Dispositivo). Sem rede: Exportar arquivo G-code e levar no pendrive.' },
];

/** Aplica rotação + escala, apoia na mesa (z = 0) e centraliza em (x, y) */
function posicionar(base: Float32Array, q: THREE.Quaternion, escala: number, x: number, y: number) {
  const e = new THREE.Matrix4().compose(new THREE.Vector3(), q, new THREE.Vector3(escala, escala, escala)).elements;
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

const fmt = (n: number, d = 1) => n.toFixed(d).replace('.', ',');

export default function Fatiador() {
  const [params] = useSearchParams();
  const [modelo, setModelo] = useState<ModeloId | null>(null);
  const [arquivo, setArquivo] = useState<{ nome: string; malha: Float32Array } | null>(null);
  const [q, setQ] = useState(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(...MODELOS[0].inicial)));
  const [escala, setEscala] = useState(100);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [texto, setTexto] = useState(() => (params.get('texto') ?? '').slice(0, 14));
  const [letra, setLetra] = useState(8);
  const [relevo, setRelevo] = useState(1);
  const [textoX, setTextoX] = useState(MODELOS[0].textoX);
  const [cor, setCor] = useState(CORES_PLA[0].hex);
  const [preset, setPreset] = useState(PADRAO_PRESET);
  const [h, setH] = useState(PRESETS[PADRAO_PRESET].h);
  const [paredes, setParedes] = useState(PRESETS[PADRAO_PRESET].paredes);
  const [topo, setTopo] = useState(PRESETS[PADRAO_PRESET].topo);
  const [base, setBase] = useState(PRESETS[PADRAO_PRESET].base);
  const [preench, setPreench] = useState(PRESETS[PADRAO_PRESET].preench);
  const [padrao, setPadrao] = useState<Padrao>('zigue');
  const [suportes, setSuportes] = useState(false);
  const [tipoSuporte, setTipoSuporte] = useState<'normal' | 'arvore'>('normal');
  const [angulo, setAngulo] = useState(30);
  const [borda, setBorda] = useState('Borda automática');
  const [modo, setModo] = useState<'preparar' | 'previa'>('preparar');
  const [fatiando, setFatiando] = useState(false);
  const [menuFatiar, setMenuFatiar] = useState(false);
  const [camadaVista, setCamadaVista] = useState<number | null>(null);
  const [ferramenta, setFerramenta] = useState<Ferramenta>(null);
  const [abaProc, setAbaProc] = useState<AbaProc>('qualidade');
  const [menuCtx, setMenuCtx] = useState<{ x: number; y: number } | null>(null);
  const [feito, setFeito] = useState<Record<string, boolean>>({});
  const [passo, setPasso] = useState(0);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const arquivoRef = useRef<HTMLInputElement>(null);

  const marcar = (id: string) => setFeito((f) => (f[id] ? f : { ...f, [id]: true }));
  const avisar = (t: string) => {
    setAviso(t);
    window.setTimeout(() => setAviso(''), 2600);
  };

  const temPeca = modelo !== null;
  const baseMalha = useMemo(() => {
    if (modelo === 'arquivo' && arquivo) return arquivo.malha;
    return gerarModelo(modelo && modelo !== 'arquivo' ? modelo : 'chaveiro');
  }, [modelo, arquivo]);
  const peca = useMemo(() => posicionar(baseMalha, q, escala / 100, pos.x, pos.y), [baseMalha, q, escala, pos]);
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
    if (!temPeca) return new Float32Array(0);
    if (!malhaTexto) return peca;
    const m = new Float32Array(peca.length + malhaTexto.length);
    m.set(peca);
    m.set(malhaTexto, peca.length);
    return m;
  }, [temPeca, peca, malhaTexto]);

  const bb = useMemo(() => (temPeca ? caixa(malha) : { min: [0, 0, 0], max: [0, 0, 0] }), [temPeca, malha]);
  const bal = useMemo(() => balancos(peca, angulo), [peca, angulo]);
  const geo = useMemo(() => ({ volume: volume(malha), area: area(malha), altura: bb.max[2], volumeSobBalancos: bal.volumeAbaixo }), [malha, bb, bal]);
  const est = estimar(geo, { alturaCamada: h, paredes, preenchimento: preench / 100, suportes });
  const deitada = useMemo(() => temPeca && normalDeitar(peca)[2] < -0.999, [temPeca, peca]);

  const camadaAtual = camadaVista === null ? est.camadas : Math.min(camadaVista, est.camadas);
  const previa = modo === 'previa' && temPeca;
  const zCorte = previa ? camadaAtual * h : null;
  const zContorno = (camadaAtual - 0.5) * h;
  const linhasCorte = useMemo(() => (temPeca ? contornos(malha, zContorno) : []), [temPeca, malha, zContorno]);
  const camadaSolida = camadaAtual <= base ? 'base' : camadaAtual > est.camadas - topo ? 'topo' : null;

  const temBalanco = temPeca && bal.areaProjetada > 1;
  const balancoVis = useMemo(() => (temBalanco ? soTriangulos(peca, bal.triangulos) : null), [temBalanco, peca, bal]);
  const suporteVis = useMemo(() => (suportes && temBalanco ? prismasSuporte(peca, bal.triangulos) : null), [suportes, temBalanco, peca, bal]);
  const foraDaMesa = temPeca && (bb.min[0] < -MESA / 2 || bb.max[0] > MESA / 2 || bb.min[1] < -MESA / 2 || bb.max[1] > MESA / 2 || bb.max[2] > MESA);
  const presetMudou = [h, paredes, topo, base, preench].join() !== [PRESETS[preset].h, PRESETS[preset].paredes, PRESETS[preset].topo, PRESETS[preset].base, PRESETS[preset].preench].join();

  // Conclusão automática dos passos do guia
  const concluido: Record<string, boolean> = {
    importar: temPeca,
    impressora: !!feito.impressora,
    deitar: !!deitada,
    escala: !!feito.escala,
    texto: !!limparTexto(texto).trim() && temPeca,
    processo: !!feito.processo,
    resistencia: !!feito.resistencia,
    suporte: !!feito.suporte,
    fatiar: !!feito.fatiar,
    previa: !!feito.previa,
    enviar: !!feito.enviar,
  };
  const alvo = PASSOS[passo].alvo;
  const destaque = (id: string) => (alvo === id && !concluido[PASSOS[passo].id] ? 'guia-alvo' : '');

  const trocarModelo = (id: ModeloId) => {
    const m = MODELOS.find((x) => x.id === id);
    setModelo(id);
    setQ(new THREE.Quaternion().setFromEuler(new THREE.Euler(...(m?.inicial ?? [0, 0, 0]))));
    setEscala(100);
    setPos({ x: 0, y: 0 });
    setTextoX(m?.textoX ?? 0);
    setCamadaVista(null);
    setModo('preparar');
  };

  const girar = (eixo: 'x' | 'y' | 'z', sinal: 1 | -1) => {
    const r = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(eixo === 'x' ? 1 : 0, eixo === 'y' ? 1 : 0, eixo === 'z' ? 1 : 0), (sinal * Math.PI) / 2);
    setQ((v) => r.multiply(v.clone()));
  };

  const deitar = () => {
    if (!temPeca) return avisar('Importe uma peça primeiro.');
    const n = normalDeitar(peca);
    const r = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...n), new THREE.Vector3(0, 0, -1));
    setQ((v) => r.multiply(v.clone()).normalize());
    setModo('preparar');
    avisar('Apoiar face à superfície: a maior face plana foi encostada na mesa.');
  };

  const abrirStl = async (f: File) => {
    setErro('');
    try {
      if (!/\.stl$/i.test(f.name)) throw new Error('o simulador abre só .STL (o ElegooSlicer abre também .3MF, .STEP, .OBJ e .SVG)');
      const g = new STLLoader().parse(await f.arrayBuffer());
      if (g.getAttribute('position').count / 3 > 400000) throw new Error('arquivo grande demais para o navegador (mais de 400 mil triângulos)');
      const m = malhaDeStl(g);
      const bbm = caixa(m);
      const maior = Math.max(...bbm.max.map((v, i) => v - bbm.min[i]));
      setArquivo({ nome: f.name, malha: m });
      setModelo('arquivo');
      setQ(new THREE.Quaternion());
      setEscala(maior > 220 ? Math.floor((220 / maior) * 100) : 100);
      setPos({ x: 0, y: 0 });
      setTextoX(0);
      setModo('preparar');
    } catch (e) {
      setErro(`Não consegui abrir: ${(e as Error).message}.`);
    }
  };

  const aplicarPreset = (i: number) => {
    const p = PRESETS[i];
    setPreset(i);
    setH(p.h);
    setParedes(p.paredes);
    setTopo(p.topo);
    setBase(p.base);
    setPreench(p.preench);
    marcar('processo');
  };

  const fatiar = () => {
    if (!temPeca) return avisar('A mesa está vazia: importe uma peça.');
    setFatiando(true);
    window.setTimeout(() => {
      setFatiando(false);
      setModo('previa');
      setCamadaVista(null);
      setFerramenta(null);
      marcar('fatiar');
    }, 900);
  };

  const exportar = () => {
    if (!temPeca) return;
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

  const escolherFerramenta = (f: Exclude<Ferramenta, null>) => {
    if (!temPeca) return avisar('Importe uma peça primeiro.');
    setModo('preparar');
    setFerramenta((v) => (v === f ? null : f));
    if (f === 'escala') marcar('escala');
  };

  // Atalhos do ElegooSlicer: M mover, R rotacionar, S escala, F apoiar face, T texto, Ctrl+I importar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (/INPUT|TEXTAREA|SELECT/.test(el.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        arquivoRef.current?.click();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') return setFerramenta(null), setMenuCtx(null);
      if (k === 'f') deitar();
      if (k === 'm') escolherFerramenta('mover');
      if (k === 'r') escolherFerramenta('rotacionar');
      if (k === 's') escolherFerramenta('escala');
      if (k === 't') escolherFerramenta('texto');
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  const dims = [0, 1, 2].map((i) => fmt(bb.max[i] - bb.min[i]));
  const p = PASSOS[passo];

  return (
    <>
      <CabecalhoPagina
        rotulo="Simulador do ElegooSlicer"
        titulo="Aprenda o fatiador da bancada antes de sentar nela."
        texto={
          <>
            Uma réplica simplificada do <b>ElegooSlicer</b> usado nas Centauri Carbon, com os mesmos nomes, abas, atalhos e predefinições.
            Siga o passo a passo: ele aponta onde clicar e marca cada etapa quando você faz.
          </>
        }
        cor="var(--wb-green)"
      />

      <section aria-label="Simulador do ElegooSlicer" className="tema-claro px-3 pb-10 sm:px-6">
        {/* Passo a passo guiado */}
        <div className="mx-auto mb-4 max-w-[1440px] rounded-[18px] border-[1.5px] border-wb-ink bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-start gap-4">
            <div className="min-w-0 flex-1">
              <p className="font-key text-[12px] font-bold text-wb-ink-3">passo {passo + 1} de {PASSOS.length}</p>
              <p className="mt-1 flex items-center gap-2 text-[19px] font-extrabold">
                {concluido[p.id] && <span className="grid h-6 w-6 place-items-center rounded-full bg-wb-green text-white"><Check className="h-4 w-4" strokeWidth={3} /></span>}
                {p.titulo}
              </p>
              <p className="mt-1 max-w-[70ch] text-[15px] leading-relaxed text-wb-ink-2" aria-live="polite"><ComSiglas>{p.texto}</ComSiglas></p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {['impressora', 'enviar'].includes(p.id) && !concluido[p.id] && (
                <button type="button" onClick={() => marcar(p.id)} className="wb-btn h-10 bg-white px-3 text-[14px]">
                  <Check className="h-4 w-4" /> Conferi
                </button>
              )}
              <button type="button" aria-label="Passo anterior" disabled={passo === 0} onClick={() => setPasso(passo - 1)} className="wb-btn h-10 w-10 bg-white disabled:opacity-40">
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button type="button" disabled={passo === PASSOS.length - 1} onClick={() => setPasso(passo + 1)} className={`wb-btn h-10 px-4 text-[14px] disabled:opacity-40 ${concluido[p.id] ? 'wb-btn-primary' : 'bg-white'}`}>
                Próximo <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <ol className="mt-4 flex gap-1" aria-label="Progresso do passo a passo">
            {PASSOS.map((x, i) => (
              <li key={x.id} className="flex-1">
                <button
                  type="button"
                  onClick={() => setPasso(i)}
                  aria-label={`Passo ${i + 1}: ${x.titulo}${concluido[x.id] ? ' (feito)' : ''}`}
                  aria-current={i === passo ? 'step' : undefined}
                  className={`block h-2 w-full rounded-full transition-colors ${concluido[x.id] ? 'bg-wb-green' : i === passo ? 'bg-wb-ink' : 'bg-wb-line'}`}
                />
              </li>
            ))}
          </ol>
        </div>

        {/* Janela do programa */}
        <div className="elegoo mx-auto max-w-[1440px] overflow-hidden rounded-[14px] border-[1.5px] border-wb-ink shadow-[6px_6px_0_var(--wb-ink)]">
          {/* Barra de abas */}
          <div className="flex items-stretch justify-between bg-[#3b4045] text-white">
            <div className="flex min-w-0 overflow-x-auto">
              {[
                { id: 'preparar' as const, nome: 'Preparar', Icone: Box },
                { id: 'previa' as const, nome: 'Pré-visualizar', Icone: Layers },
              ].map(({ id, nome, Icone }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => (id === 'previa' ? fatiar() : setModo('preparar'))}
                  aria-pressed={modo === id}
                  className={`flex h-12 shrink-0 items-center gap-2 px-5 text-[15.5px] ${modo === id ? 'bg-[#1a86f0]' : 'hover:bg-white/10'}`}
                >
                  <Icone className="h-5 w-5" strokeWidth={1.6} /> {nome}
                </button>
              ))}
              <span className="hidden h-12 shrink-0 items-center gap-2 px-5 text-[15.5px] text-white/45 md:flex" title="No laboratório: envia o arquivo para a impressora pela rede">
                <Printer className="h-5 w-5" strokeWidth={1.6} /> Dispositivo
              </span>
            </div>
            <div className="relative flex shrink-0 items-center gap-px p-1.5">
              <button
                type="button"
                id="btn-fatiar-menu"
                aria-label="Mais opções de fatiamento"
                aria-expanded={menuFatiar}
                onClick={() => setMenuFatiar((v) => !v)}
                className={`grid h-9 w-9 place-items-center rounded-l-full bg-[#1a86f0] hover:bg-[#1576d6] ${destaque('btn-fatiar-menu')}`}
              >
                <ChevronDown className="h-4 w-4" />
              </button>
              <button type="button" id="btn-fatiar" onClick={fatiar} className={`h-9 rounded-r-md bg-[#1a86f0] px-4 text-[15px] font-semibold hover:bg-[#1576d6] ${destaque('btn-fatiar')}`}>
                {fatiando ? 'Fatiando…' : 'Fatiar Mesa'}
              </button>
              {menuFatiar && (
                <div className="absolute right-1.5 top-full z-30 mt-1 w-64 overflow-hidden rounded-md bg-white py-1 text-[14px] text-[#222] shadow-xl">
                  {['Fatiar Mesa', 'Fatiar Tudo'].map((t) => (
                    <button key={t} type="button" onClick={() => { setMenuFatiar(false); fatiar(); }} className="block w-full px-4 py-2 text-left hover:bg-[#eef5ff]">{t}</button>
                  ))}
                  {['Imprimir mesa', 'Exportar arquivo G-code'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setMenuFatiar(false);
                        marcar('enviar');
                        avisar(t === 'Imprimir mesa' ? 'Na bancada, isto envia para a Centauri Carbon escolhida em Dispositivo.' : 'Na bancada, isto salva o .gcode para levar no pendrive.');
                      }}
                      className="block w-full border-t border-[#eee] px-4 py-2 text-left hover:bg-[#eef5ff]"
                    >
                      {t} <span className="text-[12px] text-[#888]">(simulado)</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid bg-[#f3f4f6] text-[#1f2329] lg:grid-cols-[340px_1fr]">
            {/* Painel lateral */}
            <aside className="order-2 min-w-0 border-t border-[#dcdfe3] bg-white lg:order-1 lg:max-h-[660px] lg:overflow-y-auto lg:border-r lg:border-t-0">
              <div id="sec-impressora" className={destaque('sec-impressora')}>
                <Cabeca icone={<Printer className="h-4 w-4" />} titulo="Impressora" />
                <div className="space-y-2 px-4 py-3 text-[14px]">
                  <Seletor valor="Elegoo Centauri Carbon 0.4 nozzle" />
                  <div className="flex items-center gap-2">
                    <span className="shrink-0">Tipo de mesa</span>
                    <Seletor valor="Placa de Impressão Texturizada" apagado />
                  </div>
                </div>
                <Cabeca icone={<Disc3 className="h-4 w-4" />} titulo="Filamento" />
                <div className="flex items-center gap-2 px-4 py-3 text-[14px]">
                  <span className="grid h-8 w-7 shrink-0 place-items-center rounded-sm text-[13px] font-bold text-white" style={{ background: cor }}>1</span>
                  <div className="min-w-0 flex-1"><Seletor valor="Elegoo PLA" /></div>
                </div>
                <div className="flex flex-wrap gap-1.5 px-4 pb-3">
                  {CORES_PLA.map((c) => (
                    <button key={c.hex} type="button" aria-label={`Cor do filamento: ${c.nome}`} aria-pressed={cor === c.hex} onClick={() => setCor(c.hex)} className={`h-7 w-7 rounded-sm border-2 ${cor === c.hex ? 'border-[#1a86f0]' : 'border-transparent'}`} style={{ background: c.hex }} />
                  ))}
                  <span className="ml-1 self-center text-[12px] text-[#888]">bico 210 °C · mesa 60 °C</span>
                </div>
              </div>

              <div id="sec-processo" className={destaque('sec-processo')}>
                <Cabeca icone={<Layers className="h-4 w-4" />} titulo="Processo">
                  <span className="ml-2 rounded-full bg-[#1a86f0] px-2.5 py-0.5 text-[12.5px] text-white">Global</span>
                  <span className="rounded-full px-2 py-0.5 text-[12.5px] text-[#888]">Objetos</span>
                </Cabeca>
                <div className="px-4 pt-3">
                  <label className="sr-only" htmlFor="preset">Predefinição do processo</label>
                  <select
                    id="preset"
                    value={preset}
                    onChange={(e) => aplicarPreset(Number(e.target.value))}
                    className="h-9 w-full rounded border border-[#d0d4d9] bg-white px-2 text-[13.5px] outline-none focus:border-[#1a86f0]"
                  >
                    {PRESETS.map((x, i) => (
                      <option key={x.nome} value={i}>{x.nome}{i === preset && presetMudou ? ' *' : ''}</option>
                    ))}
                  </select>
                  {presetMudou && <p className="mt-1 text-[12px] text-[#b26b00]">* valores alterados nesta predefinição</p>}
                </div>
                <div role="tablist" aria-label="Abas do processo" className="mt-2 flex gap-4 overflow-x-auto border-b border-[#e3e5e8] px-4">
                  {ABAS_PROC.map((a) => (
                    <button
                      key={a.id}
                      id={`aba-${a.id}`}
                      role="tab"
                      aria-selected={abaProc === a.id}
                      onClick={() => {
                        setAbaProc(a.id);
                        if (a.id === 'resistencia' || a.id === 'suporte') marcar(a.id);
                      }}
                      className={`relative shrink-0 py-2 text-[14.5px] ${abaProc === a.id ? 'font-semibold text-[#1f2329]' : 'text-[#7a828c] hover:text-[#1f2329]'} ${destaque(`aba-${a.id}`)}`}
                    >
                      {a.nome}
                      {abaProc === a.id && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#1a86f0]" />}
                    </button>
                  ))}
                </div>
                <div role="tabpanel" aria-labelledby={`aba-${abaProc}`} className="space-y-1 px-4 py-3 text-[14px]">
                  {abaProc === 'qualidade' && (
                    <>
                      <Grupo titulo="Altura da camada" />
                      <Campo rotulo="Altura da camada" un="mm">
                        <select value={h} onChange={(e) => setH(Number(e.target.value))} className="campo">
                          {[0.12, 0.16, 0.2, 0.24, 0.28].map((v) => <option key={v} value={v}>{fmt(v, 2).replace(/0$/, '')}</option>)}
                        </select>
                      </Campo>
                      <Campo rotulo="Altura da primeira camada" un="mm"><input readOnly value="0,2" className="campo" /></Campo>
                      <Grupo titulo="Costura" />
                      <Campo rotulo="Posição da costura"><select className="campo" defaultValue="Alinhado"><option>Alinhado</option><option>Mais próximo</option><option>Atrás</option><option>Aleatório</option></select></Campo>
                      <Explica>Camada fina (0,12) deixa a peça mais lisa e demora bem mais. 0,20 é o equilíbrio usado na oficina.</Explica>
                    </>
                  )}
                  {abaProc === 'resistencia' && (
                    <>
                      <Grupo titulo="Perímetros" />
                      <Campo rotulo="Perímetros"><Numero v={paredes} min={1} max={10} on={setParedes} /></Campo>
                      <Grupo titulo="Camadas de topo/base" />
                      <Campo rotulo="Camadas de topo"><Numero v={topo} min={0} max={12} on={setTopo} /></Campo>
                      <Campo rotulo="Camadas de base"><Numero v={base} min={0} max={12} on={setBase} /></Campo>
                      <Grupo titulo="Preenchimento" />
                      <Campo rotulo="Densidade do preenchimento" un="%"><Numero v={preench} min={0} max={100} passo={5} on={setPreench} /></Campo>
                      <Campo rotulo="Padrão de preenchimento">
                        <select value={padrao} onChange={(e) => setPadrao(e.target.value as Padrao)} className="campo">
                          {PADROES.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                        </select>
                      </Campo>
                      <Explica>A resistência vem dos perímetros. Preenchimento acima de 40% gasta muito e ganha pouco.</Explica>
                    </>
                  )}
                  {abaProc === 'suporte' && (
                    <>
                      <Grupo titulo="Suporte" />
                      <Campo rotulo="Ativar suporte">
                        <input type="checkbox" checked={suportes} onChange={(e) => setSuportes(e.target.checked)} className="h-5 w-5 accent-[#1a86f0]" />
                      </Campo>
                      <Campo rotulo="Tipo">
                        <select value={tipoSuporte} onChange={(e) => setTipoSuporte(e.target.value as 'normal' | 'arvore')} className="campo" disabled={!suportes}>
                          <option value="normal">Normal (automático)</option>
                          <option value="arvore">Árvore (automático)</option>
                        </select>
                      </Campo>
                      <Campo rotulo="Ângulo de limite" un="°"><Numero v={angulo} min={0} max={90} passo={5} on={setAngulo} /></Campo>
                      <Explica>
                        {temBalanco ? 'Há partes no ar nesta posição (em vermelho). Tente girar ou apoiar outra face antes de ligar o suporte.' : 'Nada fica no ar nesta posição: pode imprimir sem suporte.'}
                      </Explica>
                    </>
                  )}
                  {abaProc === 'outros' && (
                    <>
                      <Grupo titulo="Aderência à mesa" />
                      <Campo rotulo="Tipo de borda">
                        <select value={borda} onChange={(e) => setBorda(e.target.value)} className="campo">
                          {['Borda automática', 'Sem borda', 'Somente externa'].map((x) => <option key={x}>{x}</option>)}
                        </select>
                      </Campo>
                      <Campo rotulo="Voltas de saia"><input readOnly value="0" className="campo" /></Campo>
                      <Explica>A borda ajuda peças pequenas ou altas a não descolarem. No chaveiro, “Borda automática” resolve.</Explica>
                    </>
                  )}
                </div>
              </div>
            </aside>

            {/* Cena 3D */}
            <div
              className="relative order-1 h-[58vh] min-h-[400px] lg:order-2 lg:h-[660px]"
              onContextMenu={(e) => {
                if (!temPeca || previa) return;
                e.preventDefault();
                const r = e.currentTarget.getBoundingClientRect();
                setMenuCtx({ x: Math.max(4, Math.min(e.clientX - r.left, r.width - 232)), y: Math.max(4, Math.min(e.clientY - r.top, r.height - 170)) });
              }}
              onClick={() => menuCtx && setMenuCtx(null)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) abrirStl(f);
              }}
            >
              <Cena malha={malha} balanco={!previa && temBalanco ? balancoVis : null} suporte={suporteVis} zCorte={zCorte} contornos={linhasCorte} cor={cor} foraDaMesa={!!foraDaMesa} />

              {/* Barra de ferramentas (Preparar) */}
              {!previa && (
                <div className="absolute left-1/2 top-2 z-10 flex max-w-[calc(100%-16px)] -translate-x-1/2 items-center gap-0.5 overflow-x-auto rounded-md bg-white/95 p-1 shadow">
                  <Ferr id="btn-importar" dica="Importar (Ctrl+I)" onClick={() => arquivoRef.current?.click()} classe={destaque('btn-importar')}><Upload className="h-5 w-5" /></Ferr>
                  <Ferr dica="Organizar (A)" onClick={() => { setPos({ x: 0, y: 0 }); avisar('Organizar: peça centralizada na mesa.'); }}><LayoutGrid className="h-5 w-5" /></Ferr>
                  <span className="mx-1 h-6 w-px bg-[#d0d4d9]" />
                  <Ferr dica="Mover (M)" ativo={ferramenta === 'mover'} onClick={() => escolherFerramenta('mover')}><Move className="h-5 w-5" /></Ferr>
                  <Ferr dica="Rotacionar (R)" ativo={ferramenta === 'rotacionar'} onClick={() => escolherFerramenta('rotacionar')}><RotateCw className="h-5 w-5" /></Ferr>
                  <Ferr id="btn-escala" dica="Escala (S)" ativo={ferramenta === 'escala'} onClick={() => escolherFerramenta('escala')} classe={destaque('btn-escala')}><Scaling className="h-5 w-5" /></Ferr>
                  <Ferr id="btn-deitar" dica="Apoiar face à superfície (F)" onClick={deitar} classe={destaque('btn-deitar')}><IconeApoiar /></Ferr>
                  <Ferr id="btn-texto" dica="Texto (T)" ativo={ferramenta === 'texto'} onClick={() => escolherFerramenta('texto')} classe={destaque('btn-texto')}><Type className="h-5 w-5" /></Ferr>
                </div>
              )}
              <input ref={arquivoRef} type="file" accept=".stl" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => e.target.files?.[0] && abrirStl(e.target.files[0])} />

              {/* Mesa vazia: escolher peça */}
              {!temPeca && (
                <div className="absolute inset-0 z-10 grid place-items-center bg-black/25 p-4">
                  <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl">
                    <p className="text-[16px] font-bold">Importar 3MF/STL/STEP/SVG/OBJ/AMF</p>
                    <p className="mt-1 text-[13.5px] text-[#666]">Escolha uma peça de exemplo ou abra um .STL do seu computador. Nada é enviado: o arquivo abre só no navegador.</p>
                    <div className="mt-4 grid gap-2">
                      {MODELOS.map((m) => (
                        <button key={m.id} type="button" onClick={() => trocarModelo(m.id)} className="rounded-md border border-[#d0d4d9] p-3 text-left hover:border-[#1a86f0] hover:bg-[#eef5ff]">
                          <span className="block text-[14.5px] font-semibold">{m.nome}</span>
                          <span className="block text-[12.5px] text-[#777]">{m.desc}</span>
                        </button>
                      ))}
                      <button type="button" onClick={() => arquivoRef.current?.click()} className="flex items-center justify-center gap-2 rounded-md bg-[#1a86f0] p-3 text-[14.5px] font-semibold text-white hover:bg-[#1576d6]">
                        <Upload className="h-4 w-4" /> Abrir .STL do computador
                      </button>
                      {erro && <p role="alert" className="text-[13px] text-[#d33]">{erro}</p>}
                    </div>
                  </div>
                </div>
              )}

              {/* Painéis das ferramentas */}
              {!previa && temPeca && ferramenta && (
                <div className="absolute left-2 top-16 z-10 w-[270px] max-w-[calc(100%-16px)] rounded-md bg-white p-3 text-[13.5px] shadow-lg">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="font-semibold">{{ mover: 'Mover', rotacionar: 'Rotacionar', escala: 'Escala', texto: 'Texto em relevo' }[ferramenta]}</p>
                    <button type="button" aria-label="Fechar ferramenta" onClick={() => setFerramenta(null)} className="grid h-7 w-7 place-items-center rounded hover:bg-[#f0f1f3]"><X className="h-4 w-4" /></button>
                  </div>
                  {ferramenta === 'mover' && (
                    <div className="space-y-1.5">
                      {(['x', 'y'] as const).map((e) => (
                        <Campo key={e} rotulo={`Posição ${e.toUpperCase()}`} un="mm">
                          <Numero v={Math.round(pos[e] + MESA / 2)} min={0} max={MESA} on={(v) => setPos({ ...pos, [e]: v - MESA / 2 })} />
                        </Campo>
                      ))}
                      <Explica>Mantenha a peça dentro da área da mesa (256 × 256 mm). Fora dela, a borda fica vermelha.</Explica>
                    </div>
                  )}
                  {ferramenta === 'rotacionar' && (
                    <div className="space-y-2">
                      {(['x', 'y', 'z'] as const).map((e) => (
                        <div key={e} className="flex items-center gap-2">
                          <span className="w-4 font-semibold" style={{ color: { x: '#e04040', y: '#30a030', z: '#3060e0' }[e] }}>{e.toUpperCase()}</span>
                          <button type="button" onClick={() => girar(e, -1)} className="flex h-8 flex-1 items-center justify-center gap-1 rounded border border-[#d0d4d9] hover:bg-[#f0f1f3]"><RotateCcw className="h-4 w-4" /> −90°</button>
                          <button type="button" onClick={() => girar(e, 1)} className="flex h-8 flex-1 items-center justify-center gap-1 rounded border border-[#d0d4d9] hover:bg-[#f0f1f3]"><RotateCw className="h-4 w-4" /> +90°</button>
                        </div>
                      ))}
                      <Explica>Procure a posição em que nada fica no ar. Para deitar rápido, use Apoiar face (F).</Explica>
                    </div>
                  )}
                  {ferramenta === 'escala' && (
                    <div className="space-y-1.5">
                      <Campo rotulo="Escala" un="%"><Numero v={escala} min={10} max={400} passo={5} on={setEscala} /></Campo>
                      {['X', 'Y', 'Z'].map((e, i) => (
                        <Campo key={e} rotulo={`Tamanho ${e}`} un="mm"><input readOnly value={dims[i]} className="campo" /></Campo>
                      ))}
                      <Explica>A escala muda as três medidas juntas (escala uniforme). 100% é o tamanho original do arquivo.</Explica>
                    </div>
                  )}
                  {ferramenta === 'texto' && (
                    <div className="space-y-1.5">
                      <input
                        value={texto}
                        maxLength={14}
                        placeholder="Digite o nome"
                        aria-label="Texto"
                        onChange={(e) => setTexto(e.target.value.toUpperCase())}
                        className="h-9 w-full rounded border border-[#d0d4d9] px-2 font-semibold outline-none focus:border-[#1a86f0]"
                      />
                      <Campo rotulo="Fonte"><select className="campo" disabled><option>Helvetica (simulador)</option></select></Campo>
                      <Campo rotulo="Altura" un="mm"><Numero v={letra} min={3} max={20} passo={0.5} on={setLetra} /></Campo>
                      <Campo rotulo="Profundidade" un="mm"><Numero v={relevo} min={0.4} max={3} passo={0.2} on={setRelevo} /></Campo>
                      <Campo rotulo="Posição X" un="mm"><Numero v={textoX} min={-40} max={40} on={setTextoX} /></Campo>
                      {texto !== limparTexto(texto) && <Explica>Acentos somem no simulador (a fonte 3D daqui não tem). No ElegooSlicer eles funcionam.</Explica>}
                      <Explica>Letras com menos de 5 mm de altura perdem detalhe. Profundidade de 1 mm = 5 camadas de 0,2 mm.</Explica>
                    </div>
                  )}
                </div>
              )}

              {/* Menu do botão direito */}
              {menuCtx && (
                <div className="absolute z-20 w-56 rounded-md bg-white py-1 text-[13.5px] shadow-xl" style={{ left: menuCtx.x, top: menuCtx.y }} role="menu">
                  <p className="px-3 py-1.5 text-[12px] text-[#888]">Adicionar Peça ▸</p>
                  <button role="menuitem" type="button" onClick={() => { setMenuCtx(null); setFerramenta('texto'); }} className="block w-full px-5 py-1.5 text-left hover:bg-[#eef5ff]">Texto</button>
                  <div className="my-1 border-t border-[#eee]" />
                  <button role="menuitem" type="button" onClick={() => { setMenuCtx(null); deitar(); }} className="block w-full px-3 py-1.5 text-left hover:bg-[#eef5ff]">Apoiar face à superfície</button>
                  <button role="menuitem" type="button" onClick={() => { setMenuCtx(null); setModelo(null); setTexto(''); }} className="block w-full px-3 py-1.5 text-left hover:bg-[#eef5ff]">Excluir</button>
                </div>
              )}

              {/* Selos de estado */}
              {temPeca && (
                <div className="pointer-events-none absolute bottom-2 left-2 z-10 flex flex-wrap gap-1.5">
                  <span className="rounded bg-black/70 px-2 py-1 font-key text-[12px] text-white">{dims[0]} × {dims[1]} × {dims[2]} mm</span>
                  {!previa && temBalanco && <span className="rounded bg-[#d33] px-2 py-1 text-[12px] font-semibold text-white">{suportes ? 'Suporte ativado nas partes no ar' : 'Partes no ar (vermelho): apoie outra face ou ative suporte'}</span>}
                  {foraDaMesa && <span className="rounded bg-[#d33] px-2 py-1 text-[12px] font-semibold text-white">Fora da área de impressão</span>}
                </div>
              )}
              {aviso && <p role="status" className="absolute left-1/2 top-16 z-20 -translate-x-1/2 rounded bg-black/80 px-3 py-1.5 text-[13px] text-white">{aviso}</p>}
              {fatiando && (
                <div className="absolute inset-x-0 bottom-0 z-20 h-1 overflow-hidden bg-[#1a86f0]/20"><div className="h-full w-1/2 animate-[fatiando_0.9s_linear] bg-[#1a86f0]" /></div>
              )}

              {/* Pré-visualizar: legenda, resumo, controle de camadas e vista da camada */}
              {previa && (
                <>
                  <div className="absolute left-2 top-2 z-10 w-[230px] rounded-md bg-white/95 p-3 text-[12.5px] shadow">
                    <p className="mb-1.5 font-semibold">Tipo de Linha</p>
                    {[
                      ['Perímetro externo', CORES_LINHA.externo],
                      ['Perímetro interno', CORES_LINHA.interno],
                      ['Preenchimento', CORES_LINHA.preenchimento],
                      ['Superfície superior', CORES_LINHA.topo],
                      ['Superfície inferior', CORES_LINHA.base],
                      ...(suportes && temBalanco ? [['Suporte', CORES_LINHA.suporte]] : []),
                    ].map(([n, c]) => (
                      <p key={n} className="flex items-center gap-2 py-0.5"><span className="h-3 w-5 rounded-sm" style={{ background: c }} />{n}</p>
                    ))}
                    <div className="mt-2 border-t border-[#e3e5e8] pt-2">
                      <p className="flex justify-between"><span>Tempo de Impressão do Modelo</span></p>
                      <p className="font-key text-[15px] font-bold">{formatarTempo(est.minutos)}</p>
                      <p className="mt-1 flex justify-between"><span>Filamento</span><span className="font-key">{fmt(est.metros, 2)} m · {fmt(est.gramas)} g</span></p>
                      <p className="flex justify-between"><span>Camadas</span><span className="font-key">{est.camadas}</span></p>
                    </div>
                  </div>
                  <div id="slider-camadas" className={`absolute bottom-4 right-3 top-4 z-10 flex w-14 flex-col items-center rounded-md bg-white/95 py-2 shadow ${destaque('slider-camadas')}`}>
                    <span className="font-key text-[11px] font-bold">{camadaAtual}</span>
                    <span className="font-key text-[10px] text-[#888]">{fmt(camadaAtual * h, 2)}</span>
                    <input
                      type="range"
                      aria-label={`Camada ${camadaAtual} de ${est.camadas}`}
                      min={1}
                      max={est.camadas}
                      value={camadaAtual}
                      onChange={(e) => { setCamadaVista(Number(e.target.value)); marcar('previa'); }}
                      className="my-2 flex-1 cursor-pointer accent-[#1a86f0] [direction:rtl] [writing-mode:vertical-lr]"
                    />
                    <span className="font-key text-[11px] text-[#888]">1</span>
                  </div>
                  <div className="absolute bottom-3 right-20 z-10 hidden h-[210px] w-[280px] overflow-hidden rounded-md shadow-lg sm:block">
                    <CorteCamada contornos={linhasCorte} caixa={bb} paredes={paredes} preenchimento={preench / 100} padrao={padrao} camada={camadaAtual} total={est.camadas} solida={camadaSolida} />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Barra inferior */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dcdfe3] bg-[#fafbfc] px-4 py-2.5 text-[13px] text-[#555]">
            <p className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 shrink-0" /> Simulador didático: tempo e filamento são estimativas; o ElegooSlicer calcula o caminho exato do bico.</p>
            <button type="button" onClick={exportar} disabled={!temPeca} className="inline-flex h-9 items-center gap-2 rounded-md bg-[#1f2329] px-3 font-semibold text-white disabled:opacity-40">
              <Download className="h-4 w-4" /> Baixar .STL com o nome
            </button>
          </div>
        </div>
      </section>

      <SecaoViva aria-labelledby="t-ajustes" className="px-4 py-20 sm:px-8">
        <div className="mx-auto max-w-[1240px]">
          <TituloSecao id="t-ajustes" rotulo="Os valores da Centauri Carbon" titulo="O que vem pronto na predefinição 0.20mm Standard." cor="var(--wb-green)" />
          <Cascata className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              ['Qualidade › Altura da camada', '0,2 mm', 'Primeira camada também 0,2 mm. Para miniaturas, troque a predefinição para 0.12mm Fine.'],
              ['Resistência › Perímetros', '2', 'Com 5 camadas de topo e 3 de base. A predefinição 0.20mm Strength sobe para 6 perímetros.'],
              ['Resistência › Preenchimento', '15% Zigue-Zague', 'Decorativo: 10–15%. Funcional: 25–40%. Giroide é forte em todas as direções.'],
              ['Suporte › Ativar suporte', 'desligado', 'Tipo Normal (automático), ângulo de limite 30°. Antes de ligar, tente apoiar outra face.'],
            ].map(([t, v, d]) => (
              <CascataItem key={t} className="wb-panel p-5">
                <p className="text-[13px] text-wb-ink-3">{t}</p>
                <p className="mt-1 font-key text-[20px] font-bold">{v}</p>
                <p className="mt-3 text-[14.5px] leading-relaxed text-wb-ink-2"><ComSiglas>{d}</ComSiglas></p>
              </CascataItem>
            ))}
          </Cascata>
          <div className="mt-6">
            <Dica titulo="Elegoo PLA na Centauri Carbon">Bico a 210 °C, mesa texturizada a 60 °C, densidade 1,25 g/cm³. Esses valores vêm do perfil de filamento do próprio ElegooSlicer.</Dica>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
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

/* ---------------- Peças da interface ---------------- */

const Cabeca: React.FC<{ icone: React.ReactNode; titulo: string; children?: React.ReactNode }> = ({ icone, titulo, children }) => (
  <div className="flex items-center gap-2 bg-[#f2f3f5] px-4 py-2.5 text-[15px] text-[#1f2329]">
    <span className="text-[#1a86f0]">{icone}</span>
    {titulo}
    {children}
  </div>
);

const Seletor: React.FC<{ valor: string; apagado?: boolean }> = ({ valor, apagado }) => (
  <div className={`flex h-8 min-w-0 flex-1 items-center gap-1.5 rounded border border-[#d0d4d9] px-2 ${apagado ? 'bg-[#f2f3f5] text-[#888]' : 'bg-white'}`}>
    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#888]" />
    <span className="truncate">{valor}</span>
  </div>
);

const Grupo: React.FC<{ titulo: string }> = ({ titulo }) => (
  <p className="!mt-3 border-b border-[#eceef0] pb-1 text-[14.5px] font-semibold first:!mt-0">{titulo}</p>
);

const Campo: React.FC<{ rotulo: string; un?: string; children: React.ReactNode }> = ({ rotulo, un, children }) => (
  <label className="flex items-center justify-between gap-3 py-1">
    <span className="min-w-0 text-[#3a3f45]">{rotulo}</span>
    <span className="flex w-[150px] shrink-0 items-center gap-1">
      {children}
      {un && <span className="w-6 shrink-0 text-[12px] text-[#888]">{un}</span>}
    </span>
  </label>
);

const Numero: React.FC<{ v: number; min: number; max: number; passo?: number; on: (v: number) => void }> = ({ v, min, max, passo = 1, on }) => (
  <input
    type="number"
    value={v}
    min={min}
    max={max}
    step={passo}
    onChange={(e) => {
      const n = Number(e.target.value);
      if (!Number.isNaN(n)) on(Math.min(max, Math.max(min, n)));
    }}
    className="campo"
  />
);

const Explica: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="!mt-2 rounded bg-[#eef5ff] px-2.5 py-2 text-[12.5px] leading-snug text-[#2a4a6b]">{children}</p>
);

const Ferr: React.FC<{ id?: string; dica: string; ativo?: boolean; onClick: () => void; classe?: string; children: React.ReactNode }> = ({ id, dica, ativo, onClick, classe = '', children }) => (
  <button
    id={id}
    type="button"
    onClick={onClick}
    aria-label={dica}
    aria-pressed={ativo}
    title={dica}
    className={`grid h-10 w-10 shrink-0 place-items-center rounded text-[#3a3f45] transition-colors ${ativo ? 'bg-[#1a86f0] text-white' : 'hover:bg-[#eef5ff]'} ${classe}`}
  >
    {children}
  </button>
);

/** Ícone de "Apoiar face à superfície": losango encostando a face na mesa */
const IconeApoiar: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M12 3 20 11 13 18 5 10Z" />
    <path d="M3 21h18" />
    <path d="M13 18v3" strokeDasharray="1.5 1.5" />
  </svg>
);

