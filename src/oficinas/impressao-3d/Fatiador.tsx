import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import {
  AlertTriangle, Box, Check, ChevronDown, ChevronLeft, ChevronRight, Circle, CircleMinus, CirclePlus, Combine, Cylinder,
  Disc3, Download, Grid3x3, Layers, LayoutGrid, MousePointerClick, Move, PaintBucket, Printer, Puzzle, Ruler, Scaling,
  Search, Spline, Trash2, Type, Upload, Wand2,
} from 'lucide-react';
import { Cena, MESA } from './componentes/fatiador/Cena';
import { CORES_LINHA, CorteCamada, type Padrao } from './componentes/fatiador/CorteCamada';
import { MODELOS, TAMANHO_PRIMITIVO, gerarBase, gerarModelo, gerarSolido, gerarTexto, limparTexto, malhaDeStl, type Forma, type Furo, type ModeloId } from './componentes/fatiador/modelos';
import { Cabeca, Campo, Explica, Ferr, Grupo, Menu, Num, Seletor, fmt, type ItemMenu } from './componentes/fatiador/interface';
import { CalculadoraRolo } from './componentes/fatiador/CalculadoraRolo';
import { balancos, caixa, normalDeitar } from './lib/malha';
import { TEMPO_PREPARO, cortarCamadas, estimarCamadas, formatarTempo, type Linha } from './lib/fatiamento';
import { gerar3mf } from './lib/projeto3mf';
import { CabecalhoPagina, Dica, ProximaPagina, TituloSecao } from '../../components/ui';
import { SecaoViva } from '../../components/motion';
import { ComSiglas } from '../../components/Sigla';
import { CORES_PLA, FATIADORES } from './dados';

/* ------------------------------------------------------------------
   Réplica do ElegooSlicer 1.3 (Centauri Carbon 0.4) para a oficina.
   Rótulos, menus, atalhos, tamanhos dos primitivos e predefinições foram
   conferidos no app instalado no laboratório.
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
const PADROES: { id: Padrao; nome: string; chave: string }[] = [
  { id: 'zigue', nome: 'Retilíneo', chave: 'zig-zag' },
  { id: 'grade', nome: 'Grade', chave: 'grid' },
  { id: 'linha', nome: 'Linha', chave: 'line' },
  { id: 'cubico', nome: 'Cúbico', chave: 'cubic' },
  { id: 'giroide', nome: 'Giroide', chave: 'gyroid' },
];
const BORDAS = [
  { id: 'auto_brim', nome: 'Auto' },
  { id: 'no_brim', nome: 'Sem borda' },
  { id: 'outer_only', nome: 'Somente externa' },
];

type Parte =
  | { id: number; tipo: 'texto'; texto: string; altura: number; profundidade: number; negrito: boolean; x: number; y: number }
  | { id: number; tipo: 'positiva' | 'negativa'; forma: 'cubo' | 'cilindro'; x: number; y: number; sx: number; sy: number; sz: number };
type Base = { tipo: 'primitivo'; forma: Forma } | { tipo: 'malha'; malha: Float32Array };
type Objeto = { nome: string; base: Base; tam: [number, number, number]; q: THREE.Quaternion; pos: { x: number; y: number }; partes: Parte[] };
type Ferramenta = 'mover' | 'rotacionar' | 'escala' | 'relevo' | null;
type AbaProc = 'qualidade' | 'resistencia' | 'suporte' | 'multimaterial' | 'outros';

/* ---------------- O que cada ajuste faz (aparece ao mexer) ---------------- */
const EXPLICA: Record<string, string> = {
  h: 'Altura da camada: cada fatia da peça. Menor = superfície mais lisa e muito mais camadas (mais tempo). Maior = mais rápido, com degraus visíveis nas curvas.',
  h1: 'Altura da primeira camada: mais grossa gruda melhor e perdoa mesa um pouco torta. 0,2 mm é o padrão.',
  costura: 'Posição da costura: onde cada volta começa e termina (fica uma marquinha). “Alinhado” deixa todas numa linha só, fácil de esconder.',
  paredes: 'Perímetros: quantas voltas formam a parede. É daqui que vem a resistência. Cada volta a mais gasta mais filamento.',
  topo: 'Camadas de topo: cobertura sólida em cima. Poucas deixam o preenchimento aparecer na superfície.',
  base: 'Camadas de base: fundo sólido. A primeira camada vira a “Superfície inferior”, lisa como a mesa.',
  preench: 'Densidade do preenchimento: quanto do miolo é preenchido. 15% segura um chaveiro; acima de 40% gasta muito e ganha pouco.',
  padrao: 'Padrão de preenchimento: o desenho do miolo. Retilíneo é rápido; Giroide é forte em todas as direções; Cúbico é bom para peças altas.',
  suporte: 'Ativar suporte: imprime estruturas embaixo das partes no ar (vermelho). Gasta filamento e deixa marca onde encosta.',
  tipoSup: 'Tipo: Normal sobe reto como colunas; Árvore sobe em galhos e encosta menos na peça, mais fácil de tirar.',
  angulo: 'Ângulo de limite: faces mais deitadas que isso (medido a partir da mesa) ganham suporte. Menor = menos suporte.',
  borda: 'Tipo de borda: abas finas em volta da 1ª camada para a peça não descolar. “Auto” só coloca quando a peça é alta e estreita.',
  larguraBorda: 'Largura da borda: quanto a aba se estende para fora da peça. 5 mm é o padrão.',
  saia: 'Voltas da saia: linhas soltas em volta da peça, antes de começar. Servem para o bico “escorvar” e você conferir a 1ª camada.',
  vaso: 'Vaso espiral: imprime só a parede externa, subindo em espiral, sem topo e sem preenchimento. Bom para vasos; num chaveiro, ele fica oco!',
  preset: 'Predefinição do processo: um pacote de ajustes pronto. Trocar aqui muda camada, perímetros e camadas de topo/base de uma vez.',
  multilinhas: 'Multilinhas de preenchimento: repete cada linha do miolo. Deixe em 1.',
  fuzzy: 'Textura Fuzzy: faz a parede tremer de propósito, com aspecto áspero. Cosmético.',
};

const PASSOS: { id: string; titulo: string; texto: string; porque: string }[] = [
  { id: 'primitivo', titulo: 'Criar o corpo do chaveiro', texto: 'Clique com o botão direito na mesa vazia → Adicionar Primitivo → Cubo.', porque: 'O fatiador cria um cubo de 25,6 mm (10% da mesa de 256 mm). Ele vai virar a placa do chaveiro.' },
  { id: 'impressora', titulo: 'Conferir impressora e filamento', texto: 'No painel da esquerda: Impressora “Elegoo Centauri Carbon 0.4 nozzle” e Filamento “Elegoo PLA”. Clique em Conferi.', porque: 'O perfil certo define temperatura (210 °C), mesa (60 °C) e o tamanho da mesa. Perfil errado = impressão errada.' },
  { id: 'tamanho', titulo: 'Dar o tamanho da placa (S)', texto: 'Selecione o cubo, abra Escala (tecla S), desmarque “Escala uniforme” e digite Tamanho 50 × 22 × 3,2 mm.', porque: 'Com a escala uniforme ligada, mudar um lado muda os três. Desligada, cada eixo tem sua medida.' },
  { id: 'furo', titulo: 'Furo da argola', texto: 'Botão direito no cubo → Adicionar Peça Negativa → Cilindro. Na Escala dê 5 × 5 mm e, em Mover, leve o furo para a ponta (X ≈ 19 mm à esquerda do centro).', porque: 'Peça negativa é um “molde de vazio”: onde ela encosta, o fatiador tira material. Ela aparece cinza e transparente.' },
  { id: 'texto', titulo: 'Gravar o nome (T)', texto: 'Com o cubo selecionado, clique em Relevo (T). Digite o nome, ajuste Altura (tamanho das letras) e Profundidade (quanto sobe).', porque: 'O texto vira uma peça em cima da placa. Profundidade de 1 mm = 5 camadas de 0,2 mm de letras saltadas.' },
  { id: 'processo', titulo: 'Escolher a predefinição do Processo', texto: 'Em Processo, confira “0.20mm Standard @Elegoo CC 0.4 nozzle” (ou troque e veja o que muda).', porque: 'A predefinição é o pacote de ajustes: camada, perímetros, topo e base de uma vez.' },
  { id: 'resistencia', titulo: 'Resistência: perímetros e preenchimento', texto: 'Abra a aba Resistência. Mude Perímetros ou Densidade do preenchimento e observe o efeito no quadro azul.', porque: 'Perímetros dão força; preenchimento enche o miolo. Num chaveiro fino quase tudo é topo e base sólidos.' },
  { id: 'suporte', titulo: 'Suporte só se precisar', texto: 'Abra a aba Suporte. Se nada aparece em vermelho na peça, deixe “Ativar suporte” desligado.', porque: 'Uma placa deitada não tem nada no ar. Suporte à toa só gasta filamento.' },
  { id: 'outros', titulo: 'Aderência: borda e saia', texto: 'Abra a aba Outros e veja Tipo de borda e Voltas da saia.', porque: 'Borda segura peças altas e estreitas; o chaveiro deitado não precisa.' },
  { id: 'fatiar', titulo: 'Fatiar Mesa', texto: 'Clique em Fatiar Mesa (azul, no alto à direita).', porque: 'O programa corta a peça em camadas, calcula o caminho do bico e abre a Pré-visualizar.' },
  { id: 'previa', titulo: 'Conferir camada por camada', texto: 'Arraste o controle de camadas à direita. Confira a 1ª camada e a Estimativa Total (tempo e gramas).', porque: 'Cada cor é um Tipo de Linha. A tabela mostra quanto tempo e filamento vai em cada um.' },
  { id: 'exportar', titulo: 'Gerar o arquivo', texto: 'Clique em Exportar projeto .3MF. Abra o arquivo no ElegooSlicer da bancada: a peça e os ajustes vêm junto. Lá, Fatiar Mesa → Exportar arquivo G-code ou Imprimir.', porque: 'O .3MF guarda a peça e os ajustes do objeto. O .gcode é gerado pelo ElegooSlicer para a Centauri Carbon.' },
];

/* ---------------- Geometria ---------------- */

/** Malha local (centro em x,y = 0, z ≥ 0) do objeto com todas as peças + desenho das negativas */
function montarLocal(o: Objeto) {
  const furos: Furo[] = [];
  const negIds: number[] = [];
  o.partes.forEach((p) => p.tipo === 'negativa' && (furos.push({ forma: p.forma, x: p.x, y: p.y, sx: p.sx, sy: p.sy }), negIds.push(p.id)));
  let base: Float32Array;
  let ignorados: number[] = [];
  if (o.base.tipo === 'primitivo') {
    const r = gerarBase(o.base.forma, o.tam, furos);
    base = r.malha;
    ignorados = r.ignorados.map((i) => negIds[i]);
  } else {
    const m = o.base.malha, bb = caixa(m);
    const k = [0, 1, 2].map((i) => o.tam[i] / Math.max(1e-6, bb.max[i] - bb.min[i]));
    base = new Float32Array(m.length);
    for (let i = 0; i < m.length; i += 3) {
      base[i] = m[i] * k[0];
      base[i + 1] = m[i + 1] * k[1];
      base[i + 2] = (m[i + 2] - bb.min[2]) * k[2];
    }
    ignorados = negIds;
  }
  const topo = o.base.tipo === 'primitivo' ? o.tam[2] : caixa(base).max[2];
  const extras: Float32Array[] = [];
  const textos: Float32Array[] = [];
  const negs: Float32Array[] = [];
  for (const p of o.partes) {
    if (p.tipo === 'texto') {
      const t = gerarTexto(p.texto, p.altura, p.profundidade, p.negrito);
      if (!t) continue;
      for (let i = 0; i < t.length; i += 3) {
        t[i] += p.x;
        t[i + 1] += p.y;
        t[i + 2] += topo - 0.01;
      }
      textos.push(t);
    } else if (p.tipo === 'positiva') extras.push(gerarSolido(p.forma, p.sx, p.sy, p.sz, p.x, p.y, 0));
    else negs.push(gerarSolido(p.forma, p.sx, p.sy, topo + 0.6, p.x, p.y, -0.3));
  }
  const juntar = (lista: Float32Array[]) => {
    const out = new Float32Array(lista.reduce((s, a) => s + a.length, 0));
    let k = 0;
    for (const a of lista) out.set(a, k), (k += a.length);
    return out;
  };
  // O texto vai por último: ele se apoia no topo da peça e não conta como parte no ar
  const semTexto = base.length + extras.reduce((n, a) => n + a.length, 0);
  return { malha: juntar([base, ...extras, ...textos]), semTexto, negativas: negs.length ? juntar(negs) : null, ignorados };
}

/** Gira, apoia na mesa e coloca o centro em (x, y); a mesma transformação vale para as negativas */
function posicionar(local: Float32Array, q: THREE.Quaternion, x: number, y: number) {
  const e = new THREE.Matrix4().makeRotationFromQuaternion(q).elements;
  const rot = (m: Float32Array) => {
    const out = new Float32Array(m.length);
    for (let i = 0; i < m.length; i += 3) {
      const a = m[i], b = m[i + 1], c = m[i + 2];
      out[i] = e[0] * a + e[4] * b + e[8] * c;
      out[i + 1] = e[1] * a + e[5] * b + e[9] * c;
      out[i + 2] = e[2] * a + e[6] * b + e[10] * c;
    }
    return out;
  };
  const r = rot(local);
  const bb = caixa(r);
  const d = [x - (bb.min[0] + bb.max[0]) / 2, y - (bb.min[1] + bb.max[1]) / 2, -bb.min[2]];
  const mover = (m: Float32Array) => {
    for (let i = 0; i < m.length; i += 3) (m[i] += d[0]), (m[i + 1] += d[1]), (m[i + 2] += d[2]);
    return m;
  };
  return { malha: mover(r), aplicar: (m: Float32Array) => mover(rot(m)) };
}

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

const soTriangulos = (p: Float32Array, idx: number[]) => {
  const out = new Float32Array(idx.length * 9);
  idx.forEach((t, i) => out.set(p.subarray(t * 9, t * 9 + 9), i * 9));
  return out;
};

const volumeMalha = (m: Float32Array) => {
  let v = 0;
  for (let i = 0; i + 8 < m.length; i += 9)
    v += m[i] * (m[i + 4] * m[i + 8] - m[i + 5] * m[i + 7]) - m[i + 1] * (m[i + 3] * m[i + 8] - m[i + 5] * m[i + 6]) + m[i + 2] * (m[i + 3] * m[i + 7] - m[i + 4] * m[i + 6]);
  return Math.abs(v / 6);
};

const NOME_LINHA: Record<Linha, string> = {
  personalizado: 'Personalizado',
  externo: 'Perímetro externo',
  interno: 'Perímetro interno',
  preenchimento: 'Preenchimento',
  solido: 'Preenchimento sólido',
  superior: 'Superfície superior',
  inferior: 'Superfície inferior',
  suporte: 'Suporte',
  saia: 'Saia',
  borda: 'Borda',
  deslocamento: 'Deslocamento',
};
const COR_LINHA: Record<Linha, string> = {
  personalizado: '#5ED194',
  externo: CORES_LINHA.externo,
  interno: CORES_LINHA.interno,
  preenchimento: CORES_LINHA.preenchimento,
  solido: CORES_LINHA.solido,
  superior: CORES_LINHA.topo,
  inferior: CORES_LINHA.base,
  suporte: CORES_LINHA.suporte,
  saia: CORES_LINHA.saia,
  borda: CORES_LINHA.saia,
  deslocamento: '#38489B',
};

let proximoId = 1;

export default function Fatiador() {
  const [params] = useSearchParams();
  const nomeInicial = (params.get('texto') ?? '').slice(0, 20);

  const [obj, setObj] = useState<Objeto | null>(null);
  const [sel, setSel] = useState<'objeto' | number | null>(null);
  const [ferramenta, setFerramenta] = useState<Ferramenta>(null);
  const [uniforme, setUniforme] = useState(true);
  const [cor, setCor] = useState(CORES_PLA[0].hex);

  const [preset, setPreset] = useState(PADRAO_PRESET);
  const [h, setH] = useState(PRESETS[PADRAO_PRESET].h);
  const [h1, setH1] = useState(0.2);
  const [costura, setCostura] = useState('Alinhado');
  const [paredes, setParedes] = useState(PRESETS[PADRAO_PRESET].paredes);
  const [topo, setTopo] = useState(PRESETS[PADRAO_PRESET].topo);
  const [base, setBase] = useState(PRESETS[PADRAO_PRESET].base);
  const [preench, setPreench] = useState(PRESETS[PADRAO_PRESET].preench);
  const [padrao, setPadrao] = useState<Padrao>('zigue');
  const [suportes, setSuportes] = useState(false);
  const [tipoSuporte, setTipoSuporte] = useState<'normal' | 'arvore'>('normal');
  const [angulo, setAngulo] = useState(30);
  const [borda, setBorda] = useState('auto_brim');
  const [larguraBorda, setLarguraBorda] = useState(5);
  const [saia, setSaia] = useState(0);
  const [vaso, setVaso] = useState(false);

  const [modo, setModo] = useState<'preparar' | 'previa'>('preparar');
  const [processoVista, setProcessoVista] = useState<'global' | 'objetos'>('global');
  const [abaProc, setAbaProc] = useState<AbaProc>('qualidade');
  const [chaveFatiada, setChaveFatiada] = useState<string | null>(null);
  const [fatiando, setFatiando] = useState(false);
  const [camadaVista, setCamadaVista] = useState<number | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; itens: ItemMenu[] } | null>(null);
  const [menuExportar, setMenuExportar] = useState(false);
  const [busca, setBusca] = useState('');
  const [feito, setFeito] = useState<Record<string, boolean>>({});
  const [passo, setPasso] = useState(0);
  const [aviso, setAviso] = useState('');
  const [mudanca, setMudanca] = useState<{ campo: string; s: number; g: number } | null>(null);
  const [erro, setErro] = useState('');
  const arquivoRef = useRef<HTMLInputElement>(null);
  const cenaRef = useRef<HTMLDivElement>(null);

  const marcar = (id: string) => setFeito((f) => (f[id] ? f : { ...f, [id]: true }));
  const avisar = (t: string) => {
    setAviso(t);
    window.setTimeout(() => setAviso((a) => (a === t ? '' : a)), 3200);
  };

  /* ---------------- Geometria e fatiamento ---------------- */
  const local = useMemo(() => (obj ? montarLocal(obj) : null), [obj]);
  const posto = useMemo(() => (obj && local ? posicionar(local.malha, obj.q, obj.pos.x, obj.pos.y) : null), [obj, local]);
  const malha = posto?.malha ?? new Float32Array(0);
  const negativas = useMemo(() => (posto && local?.negativas ? posto.aplicar(local.negativas) : null), [posto, local]);
  const bb = useMemo(() => (malha.length ? caixa(malha) : { min: [0, 0, 0], max: [0, 0, 0] }), [malha]);
  const altura = bb.max[2] - bb.min[2];
  const semTexto = useMemo(() => malha.subarray(0, local?.semTexto ?? 0), [malha, local]);
  const bal = useMemo(() => (semTexto.length ? balancos(semTexto, 90 - angulo) : { areaProjetada: 0, volumeAbaixo: 0, triangulos: [] as number[] }), [semTexto, angulo]);
  const temBalanco = bal.areaProjetada > 1;
  const camadas = useMemo(() => (malha.length ? cortarCamadas(malha, altura, h, h1) : []), [malha, altura, h, h1]);
  const ajustes = { h, h1, paredes, topo, base, preenchimento: preench / 100, suporte: suportes, volumeSobBalancos: bal.volumeAbaixo, vaso, saia, borda: borda === 'no_brim' ? 0 : borda === 'outer_only' || altura > 0.75 * Math.min(bb.max[0] - bb.min[0], bb.max[1] - bb.min[1]) ? larguraBorda : 0 };
  const est = estimarCamadas(camadas, ajustes);
  const chaveAtual = JSON.stringify([malha.length, bb, h, h1, paredes, topo, base, preench, padrao, suportes, tipoSuporte, angulo, borda, larguraBorda, saia, vaso, costura]);
  const fatiado = chaveFatiada !== null && chaveFatiada === chaveAtual;
  const foraDaMesa = !!obj && (bb.min[0] < -MESA / 2 || bb.max[0] > MESA / 2 || bb.min[1] < -MESA / 2 || bb.max[1] > MESA / 2 || bb.max[2] > MESA);

  const previa = modo === 'previa' && fatiado;
  const camadaAtual = camadas.length ? (camadaVista === null ? camadas.length : Math.min(camadaVista, camadas.length)) : 0;
  const tipoCamada = (i: number): 'topo' | 'base' | 'solido' | null => (i === 0 ? 'base' : i >= camadas.length - 1 && topo ? 'topo' : i < base || i >= camadas.length - topo ? 'solido' : null);
  const caminhos = useMemo(
    () => (previa ? camadas.slice(0, camadaAtual).map((c, i) => ({ z: c.z, contornos: c.contornos, cor: i === 0 ? CORES_LINHA.base : tipoCamada(i) === 'topo' ? CORES_LINHA.topo : CORES_LINHA.externo })) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [previa, camadas, camadaAtual, topo, base]
  );

  /** Antes de cada ajuste, guarda tempo/peso para mostrar o efeito */
  const ajustar = (campo: string, aplicar: () => void) => {
    setMudanca({ campo, s: est.segundos, g: est.gramas });
    aplicar();
  };

  /* ---------------- Ações ---------------- */
  const novoObjeto = (o: Omit<Objeto, 'q' | 'pos' | 'partes'> & Partial<Pick<Objeto, 'q' | 'partes'>>) => {
    if (obj) avisar('O simulador trabalha com um objeto por vez: o anterior saiu da mesa.');
    setObj({ q: new THREE.Quaternion(), partes: [], pos: { x: 0, y: 0 }, ...o });
    setSel('objeto');
    setFerramenta(null);
    setModo('preparar');
    setCamadaVista(null);
  };

  const addPrimitivo = (forma: Forma) => novoObjeto({ nome: { cubo: 'Cubo', cilindro: 'Cilindro', disco: 'Disco' }[forma], base: { tipo: 'primitivo', forma }, tam: [...TAMANHO_PRIMITIVO[forma]] });

  const addModeloUtil = (id: Exclude<ModeloId, 'arquivo'>) => {
    const m = MODELOS.find((x) => x.id === id)!;
    const malhaBase = gerarModelo(id);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...m.inicial));
    const b = caixa(malhaBase);
    novoObjeto({ nome: m.nome, base: { tipo: 'malha', malha: malhaBase }, tam: [0, 1, 2].map((i) => b.max[i] - b.min[i]) as [number, number, number], q });
  };

  const abrirStl = async (f: File) => {
    setErro('');
    try {
      if (!/\.stl$/i.test(f.name)) throw new Error('o simulador abre só .STL (o ElegooSlicer abre também 3MF, STEP, OBJ e SVG)');
      const g = new STLLoader().parse(await f.arrayBuffer());
      if (g.getAttribute('position').count / 3 > 400000) throw new Error('arquivo grande demais para o navegador (mais de 400 mil triângulos)');
      const m = malhaDeStl(g);
      const b = caixa(m);
      novoObjeto({ nome: f.name.replace(/\.stl$/i, ''), base: { tipo: 'malha', malha: m }, tam: [0, 1, 2].map((i) => b.max[i] - b.min[i]) as [number, number, number] });
    } catch (e) {
      setErro(`Não consegui abrir: ${(e as Error).message}.`);
    }
  };

  const addParte = (tipo: 'positiva' | 'negativa' | 'texto', forma: 'cubo' | 'cilindro' = 'cilindro') => {
    if (!obj) return;
    const id = proximoId++;
    const t = 25.6 * 0.5; // o fatiador cria peças com metade do tamanho do primitivo
    const nova: Parte =
      tipo === 'texto'
        ? { id, tipo, texto: nomeInicial || 'Texto em relevo', altura: 9, profundidade: 1, negrito: true, x: 0, y: 0 }
        : { id, tipo, forma, x: 0, y: 0, sx: t, sy: t, sz: tipo === 'negativa' ? obj.tam[2] : t };
    setObj({ ...obj, partes: [...obj.partes, nova] });
    setSel(id);
    setFerramenta(tipo === 'texto' ? 'relevo' : 'escala');
    setUniforme(true);
  };

  const mudarParte = (id: number, mud: Partial<Parte>) =>
    obj && setObj({ ...obj, partes: obj.partes.map((p) => (p.id === id ? ({ ...p, ...mud } as Parte) : p)) });

  const excluir = () => {
    if (sel === 'objeto') {
      setObj(null);
      setSel(null);
    } else if (typeof sel === 'number' && obj) {
      setObj({ ...obj, partes: obj.partes.filter((p) => p.id !== sel) });
      setSel('objeto');
    }
    setFerramenta(null);
  };

  const girar = (eixo: 'x' | 'y' | 'z', graus: number) => {
    if (!obj || !graus) return;
    const r = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(eixo === 'x' ? 1 : 0, eixo === 'y' ? 1 : 0, eixo === 'z' ? 1 : 0), (graus * Math.PI) / 180);
    setObj({ ...obj, q: r.multiply(obj.q.clone()).normalize() });
  };

  const apoiarFace = () => {
    if (!obj) return avisar('Adicione ou importe uma peça primeiro.');
    const n = normalDeitar(malha);
    const r = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...n), new THREE.Vector3(0, 0, -1));
    setObj({ ...obj, q: r.multiply(obj.q.clone()).normalize() });
    avisar('Apoiar face à superfície: a maior face plana encostou na mesa.');
  };

  const escalar = (eixo: number, mm: number) => {
    if (!obj) return;
    const t = [...obj.tam] as [number, number, number];
    if (uniforme) {
      const k = mm / t[eixo];
      setObj({ ...obj, tam: t.map((v) => v * k) as [number, number, number] });
    } else {
      t[eixo] = mm;
      setObj({ ...obj, tam: t });
    }
  };

  const aplicarPreset = (i: number) =>
    ajustar('preset', () => {
      const p = PRESETS[i];
      setPreset(i);
      setH(p.h);
      setParedes(p.paredes);
      setTopo(p.topo);
      setBase(p.base);
      setPreench(p.preench);
      marcar('processo');
    });

  const fatiar = () => {
    if (!obj) return avisar('A mesa está vazia: adicione um primitivo ou importe uma peça.');
    if (foraDaMesa) return avisar('Há peça fora da área de impressão: mova para dentro da mesa antes de fatiar.');
    setFatiando(true);
    setMenu(null);
    window.setTimeout(() => {
      setFatiando(false);
      setChaveFatiada(chaveAtual);
      setModo('previa');
      setCamadaVista(null);
      setFerramenta(null);
    }, 900);
  };

  const baixar = (dados: BlobPart, nome: string, tipo: string) => {
    const url = URL.createObjectURL(new Blob([dados], { type: tipo }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };
  const nomeArquivo = () => {
    const t = obj?.partes.find((p) => p.tipo === 'texto') as Extract<Parte, { tipo: 'texto' }> | undefined;
    return (limparTexto(t?.texto ?? obj?.nome ?? 'peca').trim().toLowerCase().replace(/\s+/g, '-') || 'peca').slice(0, 40);
  };
  const exportar3mf = () => {
    if (!obj) return;
    const z = gerar3mf(malha, obj.partes.some((p) => p.tipo === 'texto') ? `Chaveiro ${nomeArquivo()}` : obj.nome, {
      layer_height: String(h),
      wall_loops: String(paredes),
      top_shell_layers: String(vaso ? 0 : topo),
      bottom_shell_layers: String(base),
      sparse_infill_density: `${vaso ? 0 : preench}%`,
      sparse_infill_pattern: PADROES.find((x) => x.id === padrao)!.chave,
      enable_support: suportes ? '1' : '0',
      support_type: tipoSuporte === 'arvore' ? 'tree(auto)' : 'normal(auto)',
      support_threshold_angle: String(angulo),
      brim_type: borda,
      brim_width: String(larguraBorda),
      seam_position: { Alinhado: 'aligned', 'Mais próximo': 'nearest', Atrás: 'back', Aleatório: 'random' }[costura] ?? 'aligned',
    });
    baixar(z, `${nomeArquivo()}.3mf`, 'model/3mf');
    marcar('exportar');
  };
  const exportarStl = () => {
    if (!obj) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(malha, 3));
    const dv = new STLExporter().parse(new THREE.Mesh(g), { binary: true }) as DataView;
    baixar(dv.buffer as ArrayBuffer, `${nomeArquivo()}.stl`, 'model/stl');
  };

  /* ---------------- Menus do botão direito (iguais aos do ElegooSlicer) ---------------- */
  const D = (rotulo: string, icone?: React.ReactNode): ItemMenu => ({ tipo: 'item', rotulo, icone, desativado: true });
  const listaPrimitivos = (acao: (f: 'cubo' | 'cilindro' | 'disco' | 'texto') => void, comDisco: boolean, comTexto: boolean, carregar: boolean): ItemMenu[] => [
    ...(carregar ? [D('Carregar...'), { tipo: 'linha' } as ItemMenu] : []),
    { tipo: 'item', rotulo: 'Cubo', icone: <Box className="h-4 w-4" />, acao: () => acao('cubo') },
    { tipo: 'item', rotulo: 'Cilindro', icone: <Cylinder className="h-4 w-4" />, acao: () => acao('cilindro') },
    D('Esfera', <Circle className="h-4 w-4" />),
    D('Cone'),
    comDisco ? { tipo: 'item', rotulo: 'Disco', icone: <Disc3 className="h-4 w-4" />, acao: () => acao('disco') } : D('Disco', <Disc3 className="h-4 w-4" />),
    D('Toro'),
    { tipo: 'linha' },
    comTexto ? { tipo: 'item', rotulo: 'Texto', icone: <Type className="h-4 w-4" />, acao: () => acao('texto') } : D('Texto', <Type className="h-4 w-4" />),
    { tipo: 'linha' },
    D('SVG', <Spline className="h-4 w-4" />),
  ];
  const menuMesa = (): ItemMenu[] => [
    { tipo: 'item', rotulo: 'Selecionar Tudo', acao: () => obj && setSel('objeto'), desativado: !obj },
    { tipo: 'item', rotulo: 'Apagar Tudo', acao: () => (setObj(null), setSel(null)), desativado: !obj },
    { tipo: 'item', rotulo: 'Organizar', acao: () => obj && setObj({ ...obj, pos: { x: 0, y: 0 } }), desativado: !obj },
    D('Recarregar Tudo'),
    { tipo: 'item', rotulo: 'Auto-orientação', acao: apoiarFace, desativado: !obj },
    D('Apagar Mesa'),
    { tipo: 'linha' },
    { tipo: 'sub', rotulo: 'Adicionar Primitivo', icone: <CirclePlus className="h-4 w-4 text-[#1677FF]" />, itens: listaPrimitivos((f) => f !== 'texto' && addPrimitivo(f), true, false, false) },
    {
      tipo: 'sub',
      rotulo: 'Adicionar Modelos Úteis',
      icone: <CirclePlus className="h-4 w-4 text-[#1677FF]" />,
      itens: MODELOS.map((m) => ({ tipo: 'item', rotulo: m.nome, acao: () => addModeloUtil(m.id as Exclude<ModeloId, 'arquivo'>) }) as ItemMenu),
    },
    { tipo: 'item', rotulo: 'Adicionar Modelos', icone: <CirclePlus className="h-4 w-4 text-[#1677FF]" />, acao: () => arquivoRef.current?.click() },
    D('Bloquear'),
    D('Editar Nome da Mesa'),
  ];
  const menuObjeto = (): ItemMenu[] => [
    D('Clonar'),
    D('Simplificar Modelo'),
    { tipo: 'linha' },
    D('Operações booleanas'),
    { tipo: 'item', rotulo: 'Centralizar', acao: () => obj && setObj({ ...obj, pos: { x: 0, y: 0 } }) },
    D('Descartar'),
    D('Dividir'),
    D('Espelhar'),
    { tipo: 'item', rotulo: 'Excluir', atalho: 'Delete', acao: () => (setSel('objeto'), setObj(null)) },
    { tipo: 'linha' },
    { tipo: 'sub', rotulo: 'Adicionar Peça', icone: <CirclePlus className="h-4 w-4 text-[#1677FF]" />, itens: listaPrimitivos((f) => (f === 'texto' ? addParte('texto') : f !== 'disco' && addParte('positiva', f)), false, true, true) },
    { tipo: 'sub', rotulo: 'Adicionar Peça Negativa', icone: <CircleMinus className="h-4 w-4 text-[#1677FF]" />, itens: listaPrimitivos((f) => f !== 'disco' && f !== 'texto' && addParte('negativa', f), false, false, true) },
    D('Adicionar Modificador'),
    D('Adicionar Bloqueador de Suporte'),
    D('Adicionar Reforço de Suporte'),
    D('Modificador em altura'),
    { tipo: 'linha' },
    { tipo: 'item', rotulo: 'Imprimível', marcado: true },
    D('Editar Configurações de Processo'),
    D('Editar na Tabela de Parâmetros'),
    { tipo: 'linha' },
    D('Recarregar do disco'),
    D('Substituir por STL'),
    { tipo: 'item', rotulo: 'Exportar como um STL...', acao: exportarStl },
    { tipo: 'item', rotulo: 'Converter de polegadas', acao: () => obj && setObj({ ...obj, tam: obj.tam.map((v) => v * 25.4) as [number, number, number] }) },
    { tipo: 'item', rotulo: 'Converter de metros', acao: () => obj && setObj({ ...obj, tam: obj.tam.map((v) => v * 1000) as [number, number, number] }) },
  ];

  // Atalhos do ElegooSlicer: Ctrl+I importar · M mover · R rotacionar · S escala · F apoiar face · T relevo · A organizar · Delete excluir
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || !cenaRef.current?.closest('section')?.matches(':hover, :focus-within')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        return arquivoRef.current?.click();
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') return setFerramenta(null), setMenu(null);
      if (!obj) return;
      const f = ({ m: 'mover', r: 'rotacionar', s: 'escala', t: 'relevo' } as const)[k as 'm'];
      if (f) return abrirFerramenta(f);
      if (k === 'f') apoiarFace();
      if (k === 'a') setObj({ ...obj, pos: { x: 0, y: 0 } });
      if (k === 'delete') excluir();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  const abrirFerramenta = (f: Exclude<Ferramenta, null>) => {
    if (!obj) return avisar('Adicione ou importe uma peça primeiro.');
    setModo('preparar');
    if (f === 'relevo') {
      const t = typeof sel === 'number' ? obj.partes.find((p) => p.id === sel && p.tipo === 'texto') : undefined;
      if (!t) return addParte('texto');
    }
    setFerramenta((v) => (v === f ? null : f));
  };

  /* ---------------- Passo a passo ---------------- */
  const parteSel = typeof sel === 'number' ? obj?.partes.find((p) => p.id === sel) : undefined;
  const furoOk = obj?.partes.some((p) => p.tipo === 'negativa' && p.forma === 'cilindro' && p.sx >= 3 && p.sx <= 9 && !local?.ignorados.includes(p.id)) ?? false;
  const concluido: Record<string, boolean> = {
    primitivo: obj?.base.tipo === 'primitivo' && obj.base.forma === 'cubo',
    impressora: !!feito.impressora,
    tamanho: !!obj && obj.base.tipo === 'primitivo' && Math.abs(obj.tam[0] - 50) <= 1 && Math.abs(obj.tam[1] - 22) <= 1 && Math.abs(obj.tam[2] - 3.2) <= 0.3,
    furo: furoOk,
    texto: obj?.partes.some((p) => p.tipo === 'texto' && limparTexto(p.texto).trim() && p.texto !== 'Texto em relevo') ?? false,
    processo: !!feito.processo,
    resistencia: !!feito.resistencia,
    suporte: !!feito.suporte,
    outros: !!feito.outros,
    fatiar: fatiado,
    previa: !!feito.previa,
    exportar: !!feito.exportar,
  };
  const p = PASSOS[passo];
  const dims = [0, 1, 2].map((i) => bb.max[i] - bb.min[i]);
  const ignorada = (id: number) => local?.ignorados.includes(id);

  /* ---------------- Render ---------------- */
  const delta = mudanca && (est.segundos !== mudanca.s || Math.abs(est.gramas - mudanca.g) > 0.005);
  const sinal = (n: number) => (n > 0 ? '+' : '');

  return (
    <>
      <CabecalhoPagina
        rotulo="Simulador do ElegooSlicer"
        titulo="Vamos criar o chaveiro do zero, dentro do fatiador."
        texto={
          <>
            Uma réplica do <b>ElegooSlicer</b> das Centauri Carbon, com os mesmos menus, nomes, atalhos, tamanhos e predefinições do programa instalado no
            laboratório. Siga o passo a passo: cada ajuste mostra o que muda na peça, no tempo e no filamento. No fim, você baixa o projeto e abre direto no
            ElegooSlicer.
          </>
        }
        cor="var(--wb-green)"
      />

      <section aria-label="Simulador do ElegooSlicer" className="tema-claro px-3 pb-10 sm:px-6">
        {/* Passo a passo */}
        <div className="mx-auto mb-4 max-w-[1480px] rounded-[18px] border-[1.5px] border-wb-ink bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-start gap-4">
            <div className="min-w-0 flex-1">
              <p className="font-key text-[12px] font-bold text-wb-ink-3">passo {passo + 1} de {PASSOS.length} · criar o chaveiro do zero</p>
              <p className="mt-1 flex items-center gap-2 text-[19px] font-extrabold">
                {concluido[p.id] && <span className="grid h-6 w-6 place-items-center rounded-full bg-wb-green text-white"><Check className="h-4 w-4" strokeWidth={3} /></span>}
                {p.titulo}
              </p>
              <p className="mt-1 max-w-[75ch] text-[15px] leading-relaxed text-wb-ink-2" aria-live="polite">
                <MousePointerClick className="mr-1 inline h-4 w-4 align-[-2px] text-wb-ink-3" />
                <ComSiglas>{p.texto}</ComSiglas>
              </p>
              <p className="mt-1 max-w-[75ch] text-[14px] leading-relaxed text-wb-ink-3">
                <b className="text-wb-ink-2">O que acontece:</b> <ComSiglas>{p.porque}</ComSiglas>
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {['impressora', 'processo'].includes(p.id) && !concluido[p.id] && (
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
          <ol className="mt-4 flex gap-1" aria-label="Progresso">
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
        <div ref={cenaRef} className="elegoo mx-auto max-w-[1480px] overflow-hidden rounded-[14px] border-[1.5px] border-wb-ink shadow-[6px_6px_0_var(--wb-ink)]" onClick={() => (setMenu(null), setMenuExportar(false))}>
          {/* Barra do título */}
          <div className="flex h-9 items-center gap-4 bg-[#262E30] px-3 text-[13px] text-white/85">
            <span className="flex items-center gap-1.5"><Box className="h-3.5 w-3.5" /> Arquivo</span>
            <span className="hidden text-white/40 sm:inline">Calibração</span>
            <span className="mx-auto truncate">{obj ? `*${obj.nome}` : 'Sem título'}</span>
          </div>
          {/* Abas e botões principais */}
          <div className="flex items-stretch justify-between bg-[#3B4446] text-white">
            <div className="flex min-w-0 overflow-x-auto">
              {[
                { id: 'preparar' as const, nome: 'Preparar', Icone: Box },
                { id: 'previa' as const, nome: 'Pré-visualizar', Icone: Layers },
              ].map(({ id, nome, Icone }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => (id === 'previa' ? (fatiado ? setModo('previa') : fatiar()) : setModo('preparar'))}
                  aria-pressed={modo === id}
                  className={`flex h-12 shrink-0 items-center gap-2 px-5 text-[15.5px] ${modo === id ? 'bg-[#1677FF]' : 'hover:bg-white/10'}`}
                >
                  <Icone className="h-5 w-5" strokeWidth={1.6} /> {nome}
                </button>
              ))}
              <span className="hidden h-12 shrink-0 items-center gap-2 px-5 text-[15.5px] text-white/40 lg:flex" title="No laboratório: escolhe a Centauri Carbon na rede e acompanha a impressão">
                <Printer className="h-5 w-5" strokeWidth={1.6} /> Dispositivo
              </span>
              <span className="hidden h-12 shrink-0 items-center gap-2 px-5 text-[15.5px] text-white/40 xl:flex">Projeto</span>
            </div>
            <div className="relative flex shrink-0 items-center gap-2 p-1.5">
              <div className="flex">
                <span className="grid h-9 w-9 place-items-center rounded-l-full bg-[#1677FF]/90"><ChevronDown className="h-4 w-4" /></span>
                <button
                  type="button"
                  id="btn-fatiar"
                  onClick={(e) => (e.stopPropagation(), fatiar())}
                  disabled={fatiado}
                  className="h-9 rounded-r-md bg-[#1677FF] px-4 text-[15px] font-semibold hover:bg-[#0f63d8] disabled:bg-[#6b6b6b] disabled:text-white/70"
                >
                  {fatiando ? 'Fatiando…' : 'Fatiar Mesa'}
                </button>
              </div>
              <div className="relative flex">
                <button
                  type="button"
                  aria-label="Mais opções de exportação"
                  aria-expanded={menuExportar}
                  onClick={(e) => (e.stopPropagation(), setMenuExportar((v) => !v))}
                  disabled={!obj}
                  className="grid h-9 w-9 place-items-center rounded-l-full bg-[#1677FF] disabled:bg-[#6b6b6b]"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  id="btn-exportar"
                  onClick={(e) => (e.stopPropagation(), exportar3mf())}
                  disabled={!fatiado}
                  title={fatiado ? 'Baixa o projeto com a peça e os ajustes' : 'Fatie a mesa primeiro'}
                  className="h-9 rounded-r-md bg-[#1677FF] px-3 text-[14.5px] font-semibold hover:bg-[#0f63d8] disabled:bg-[#6b6b6b] disabled:text-white/70 sm:px-4"
                >
                  Exportar projeto .3MF
                </button>
                {menuExportar && (
                  <div className="absolute right-0 top-full z-40 mt-1 w-72 overflow-hidden rounded-md bg-white py-1 text-[14px] text-[#222] shadow-xl" onClick={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => (setMenuExportar(false), exportar3mf())} className="block w-full px-4 py-2 text-left hover:bg-[#eef5ff]">
                      Exportar projeto .3MF <span className="block text-[12px] text-[#888]">peça + ajustes; abre no ElegooSlicer</span>
                    </button>
                    <button type="button" onClick={() => (setMenuExportar(false), exportarStl())} className="block w-full border-t border-[#eee] px-4 py-2 text-left hover:bg-[#eef5ff]">
                      Exportar como STL <span className="block text-[12px] text-[#888]">só a forma, sem ajustes</span>
                    </button>
                    <button type="button" disabled className="block w-full border-t border-[#eee] px-4 py-2 text-left text-[#aaa]">
                      Exportar arquivo G-code <span className="block text-[12px]">gerado pelo ElegooSlicer, na bancada</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid bg-[#f3f4f6] text-[#1f2329] lg:grid-cols-[380px_1fr]">
            {/* ------------- Painel lateral ------------- */}
            <aside className="order-2 min-w-0 border-t border-[#dcdfe3] bg-white lg:order-1 lg:max-h-[720px] lg:overflow-y-auto lg:border-r lg:border-t-0">
              <Cabeca icone={<Printer className="h-4 w-4" />} titulo="Impressora" />
              <div className="space-y-2 px-4 py-3 text-[14px]">
                <Seletor valor="Elegoo Centauri Carbon 0.4 nozzle" />
                <div className="flex items-center gap-2">
                  <span className="shrink-0">Tipo de mesa</span>
                  <Seletor valor="Placa de Impressão Texturizada (Lado A)" apagado />
                </div>
              </div>
              <Cabeca icone={<Disc3 className="h-4 w-4" />} titulo="Filamento" />
              <div className="flex items-center gap-2 px-4 py-3 text-[14px]">
                <span className="grid h-8 w-7 shrink-0 place-items-center rounded-sm text-[13px] font-bold text-white" style={{ background: cor }}>1</span>
                <div className="min-w-0 flex-1"><Seletor valor="Elegoo PLA" /></div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 px-4 pb-3">
                {CORES_PLA.map((c) => (
                  <button key={c.hex} type="button" aria-label={`Cor do filamento: ${c.nome}`} aria-pressed={cor === c.hex} onClick={() => setCor(c.hex)} className={`h-7 w-7 rounded-sm border-2 ${cor === c.hex ? 'border-[#1677FF]' : 'border-transparent'}`} style={{ background: c.hex }} />
                ))}
                <span className="ml-1 text-[12px] text-[#888]">bico 210 °C · mesa 60 °C</span>
              </div>

              <Cabeca icone={<Layers className="h-4 w-4" />} titulo="Processo">
                <span className="ml-2 flex rounded-full bg-[#e8eaed] p-0.5 text-[12.5px]">
                  {(['global', 'objetos'] as const).map((v) => (
                    <button key={v} type="button" aria-pressed={processoVista === v} onClick={() => setProcessoVista(v)} className={`rounded-full px-2.5 py-0.5 ${processoVista === v ? 'bg-[#1677FF] text-white' : 'text-[#666]'}`}>
                      {v === 'global' ? 'Global' : 'Objetos'}
                    </button>
                  ))}
                </span>
                <span className="ml-auto flex items-center gap-1 text-[12.5px] text-[#999]" title="As opções avançadas não estão no simulador">
                  Avançado <span className="h-4 w-7 rounded-full bg-[#ccc]" />
                </span>
              </Cabeca>

              {processoVista === 'objetos' ? (
                <div className="text-[14px]">
                  <label className="flex items-center gap-2 border-b border-[#eceef0] px-4 py-2 text-[#888]">
                    <Search className="h-4 w-4" />
                    <span className="sr-only">Pesquisar</span>
                    <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar mesa, objeto e peça." className="w-full bg-transparent outline-none" />
                  </label>
                  <p className="bg-[#9ea3a8] px-4 py-1 text-white">Mesa 1</p>
                  {!obj && <p className="px-4 py-3 text-[13px] text-[#888]">Mesa vazia.</p>}
                  {obj && (
                    <ul>
                      {[{ id: 'objeto' as const, nome: obj.nome, icone: null as React.ReactNode, nivel: 0 }, ...obj.partes.map((pt) => ({
                        id: pt.id,
                        nome: pt.tipo === 'texto' ? `Texto em relevo · ${pt.texto}` : `${pt.forma === 'cubo' ? 'Cubo' : 'Cilindro'}${pt.tipo === 'negativa' ? ' (peça negativa)' : ''}`,
                        icone: pt.tipo === 'texto' ? <Type className="h-4 w-4" /> : pt.tipo === 'negativa' ? <CircleMinus className="h-4 w-4" /> : <CirclePlus className="h-4 w-4" />,
                        nivel: 1,
                      }))]
                        .filter((it) => !busca || it.nome.toLowerCase().includes(busca.toLowerCase()))
                        .map((it) => (
                          <li key={it.id} className={`flex items-center gap-2 py-1.5 pr-3 ${sel === it.id ? 'bg-[#e8f0fe]' : 'hover:bg-[#f5f6f7]'}`} style={{ paddingLeft: 16 + it.nivel * 18 }}>
                            <button type="button" onClick={() => setSel(it.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                              <span className="text-[#1677FF]">{it.icone}</span>
                              <span className="truncate">{it.nome}</span>
                              {typeof it.id === 'number' && ignorada(it.id) && <span title="Fora da peça ou em peça importada: o simulador não recorta" className="text-[#d97706]">⚠</span>}
                            </button>
                            {it.nivel === 0 && <span className="grid h-4 w-4 place-items-center rounded-sm bg-[#1677FF] text-[10px] text-white">✓</span>}
                            <button type="button" aria-label={`Excluir ${it.nome}`} onClick={() => (setSel(it.id), it.id === 'objeto' ? (setObj(null), setSel(null)) : obj && setObj({ ...obj, partes: obj.partes.filter((x) => x.id !== it.id) }))} className="grid h-7 w-7 place-items-center rounded text-[#888] hover:bg-[#fde8e8] hover:text-[#d33]">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        ))}
                    </ul>
                  )}
                  <p className="mt-3 border-b border-[#1677FF] px-4 pb-1 font-semibold">Configurações da Mesa</p>
                  <div className="space-y-1 px-4 py-2">
                    <Campo rotulo="Tipo de mesa"><select className="campo" disabled><option>Mesa PEI Texturizada</option></select></Campo>
                    <Campo rotulo="Sequência de impressão"><select className="campo" disabled><option>Por camada</option></select></Campo>
                    <Campo rotulo="Vaso espiral" onFocus={() => setMudanca(null)}>
                      <input type="checkbox" checked={vaso} onChange={(e) => ajustar('vaso', () => setVaso(e.target.checked))} className="h-5 w-5 accent-[#1677FF]" />
                    </Campo>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 px-4 pt-3">
                    <label className="sr-only" htmlFor="preset">Predefinição do processo</label>
                    <select id="preset" value={preset} onChange={(e) => aplicarPreset(Number(e.target.value))} className="h-9 w-full rounded border border-[#d0d4d9] bg-white px-2 text-[13.5px] outline-none focus:border-[#1677FF]">
                      {PRESETS.map((x, i) => (
                        <option key={x.nome} value={i}>{x.nome}{i === preset && (h !== x.h || paredes !== x.paredes || topo !== x.topo || base !== x.base || preench !== x.preench) ? ' (modificado)' : ''}</option>
                      ))}
                    </select>
                  </div>
                  <div role="tablist" aria-label="Abas do processo" className="mt-2 flex gap-2.5 overflow-x-auto border-b border-[#e3e5e8] px-3 [scrollbar-width:none]">
                    {([['qualidade', 'Qualidade'], ['resistencia', 'Resistência'], ['suporte', 'Suporte'], ['multimaterial', 'Multimaterial'], ['outros', 'Outros']] as const).map(([id, nome]) => (
                      <button
                        key={id}
                        id={`aba-${id}`}
                        role="tab"
                        aria-selected={abaProc === id}
                        onClick={() => (setAbaProc(id), ['resistencia', 'suporte', 'outros'].includes(id) && marcar(id), setMudanca(null))}
                        className={`relative shrink-0 py-2 text-[13.5px] ${abaProc === id ? 'font-semibold text-[#1f2329]' : 'text-[#7a828c] hover:text-[#1f2329]'}`}
                      >
                        {nome}
                        {abaProc === id && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#1677FF]" />}
                      </button>
                    ))}
                  </div>
                  <div role="tabpanel" aria-labelledby={`aba-${abaProc}`} className="space-y-1 px-4 py-3 text-[14px]">
                    {abaProc === 'qualidade' && (
                      <>
                        <Grupo titulo="Altura da camada" icone={<Layers className="h-4 w-4" />} />
                        <Campo rotulo="Altura da camada" un="mm" onFocus={() => setMudanca({ campo: 'h', s: est.segundos, g: est.gramas })}>
                          <Num rotulo="Altura da camada" v={h} min={0.08} max={0.32} on={(v) => ajustar('h', () => setH(v))} />
                        </Campo>
                        <Campo rotulo="Altura da primeira camada" un="mm" onFocus={() => setMudanca({ campo: 'h1', s: est.segundos, g: est.gramas })}>
                          <Num rotulo="Altura da primeira camada" v={h1} min={0.1} max={0.32} on={(v) => ajustar('h1', () => setH1(v))} />
                        </Campo>
                        <Grupo titulo="Costura" />
                        <Campo rotulo="Posição da costura" onFocus={() => setMudanca({ campo: 'costura', s: est.segundos, g: est.gramas })}>
                          <select value={costura} onChange={(e) => ajustar('costura', () => setCostura(e.target.value))} className="campo">
                            {['Alinhado', 'Mais próximo', 'Atrás', 'Aleatório'].map((x) => <option key={x}>{x}</option>)}
                          </select>
                        </Campo>
                        <Grupo titulo="Precisão" />
                        <Campo rotulo="Parede precisa"><input type="checkbox" disabled className="h-5 w-5" /></Campo>
                        <Grupo titulo="Perímetros e superfícies" />
                        <Campo rotulo="Perímetro único em superfícies superiores"><input type="checkbox" defaultChecked className="h-5 w-5 accent-[#1677FF]" /></Campo>
                      </>
                    )}
                    {abaProc === 'resistencia' && (
                      <>
                        <Grupo titulo="Perímetros" />
                        <Campo rotulo="Perímetros" onFocus={() => setMudanca({ campo: 'paredes', s: est.segundos, g: est.gramas })}>
                          <Num rotulo="Perímetros" casas={0} v={paredes} min={1} max={10} on={(v) => ajustar('paredes', () => setParedes(v))} />
                        </Campo>
                        <Grupo titulo="Camadas de topo/base" />
                        <Campo rotulo="Camadas de topo" un="camadas" onFocus={() => setMudanca({ campo: 'topo', s: est.segundos, g: est.gramas })}>
                          <Num rotulo="Camadas de topo" casas={0} v={topo} min={0} max={20} on={(v) => ajustar('topo', () => setTopo(v))} />
                        </Campo>
                        <Campo rotulo="Espessura da parede de topo" un="mm"><input readOnly value={fmt(topo * h)} className="campo" /></Campo>
                        <Campo rotulo="Camadas de base" un="camadas" onFocus={() => setMudanca({ campo: 'base', s: est.segundos, g: est.gramas })}>
                          <Num rotulo="Camadas de base" casas={0} v={base} min={0} max={20} on={(v) => ajustar('base', () => setBase(v))} />
                        </Campo>
                        <Campo rotulo="Espessura da base" un="mm"><input readOnly value={fmt(h1 + (base - 1) * h)} className="campo" /></Campo>
                        <Grupo titulo="Preenchimento" />
                        <Campo rotulo="Densidade do preenchimento" un="%" onFocus={() => setMudanca({ campo: 'preench', s: est.segundos, g: est.gramas })}>
                          <Num rotulo="Densidade do preenchimento" casas={0} v={preench} min={0} max={100} on={(v) => ajustar('preench', () => setPreench(v))} />
                        </Campo>
                        <Campo rotulo="Multilinhas de Preenchimento" onFocus={() => setMudanca({ campo: 'multilinhas', s: est.segundos, g: est.gramas })}><input readOnly value="1" className="campo" /></Campo>
                        <Campo rotulo="Padrão de preenchimento" onFocus={() => setMudanca({ campo: 'padrao', s: est.segundos, g: est.gramas })}>
                          <select value={padrao} onChange={(e) => ajustar('padrao', () => setPadrao(e.target.value as Padrao))} className="campo">
                            {PADROES.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                          </select>
                        </Campo>
                        <Campo rotulo="Padrão de preenchimento sólido interno"><select className="campo" disabled><option>Monótono</option></select></Campo>
                      </>
                    )}
                    {abaProc === 'suporte' && (
                      <>
                        <Grupo titulo="Suporte" />
                        <Campo rotulo="Ativar suporte" onFocus={() => setMudanca({ campo: 'suporte', s: est.segundos, g: est.gramas })}>
                          <input type="checkbox" checked={suportes} onChange={(e) => ajustar('suporte', () => setSuportes(e.target.checked))} className="h-5 w-5 accent-[#1677FF]" />
                        </Campo>
                        <Campo rotulo="Tipo" onFocus={() => setMudanca({ campo: 'tipoSup', s: est.segundos, g: est.gramas })}>
                          <select value={tipoSuporte} onChange={(e) => ajustar('tipoSup', () => setTipoSuporte(e.target.value as 'normal' | 'arvore'))} className="campo" disabled={!suportes}>
                            <option value="normal">Normal (automático)</option>
                            <option value="arvore">Árvore (automático)</option>
                          </select>
                        </Campo>
                        <Campo rotulo="Ângulo de limite" un="°" onFocus={() => setMudanca({ campo: 'angulo', s: est.segundos, g: est.gramas })}>
                          <Num rotulo="Ângulo de limite" casas={0} v={angulo} min={0} max={90} on={(v) => ajustar('angulo', () => setAngulo(v))} desativado={!suportes} />
                        </Campo>
                        <Campo rotulo="Sobreposição de limiar" un="%"><input readOnly value="50" disabled className="campo" /></Campo>
                        <Campo rotulo="Somente na mesa"><input type="checkbox" disabled className="h-5 w-5" /></Campo>
                        <Explica>{temBalanco ? 'Há partes no ar nesta posição (vermelho na peça). Antes de ativar o suporte, tente Apoiar face (F) ou girar a peça.' : 'Nada fica no ar nesta posição: imprime sem suporte.'}</Explica>
                      </>
                    )}
                    {abaProc === 'multimaterial' && <Explica>A Centauri Carbon tem um bico e um carretel: uma cor por impressão. Troca de cor no meio exige pausar e trocar o filamento.</Explica>}
                    {abaProc === 'outros' && (
                      <>
                        <Grupo titulo="Saia" />
                        <Campo rotulo="Voltas da saia" onFocus={() => setMudanca({ campo: 'saia', s: est.segundos, g: est.gramas })}>
                          <Num rotulo="Voltas da saia" casas={0} v={saia} min={0} max={10} on={(v) => ajustar('saia', () => setSaia(v))} />
                        </Campo>
                        <Campo rotulo="Altura da saia" un="camadas"><input readOnly value="1" disabled className="campo" /></Campo>
                        <Grupo titulo="Borda" />
                        <Campo rotulo="Tipo de borda" onFocus={() => setMudanca({ campo: 'borda', s: est.segundos, g: est.gramas })}>
                          <select value={borda} onChange={(e) => ajustar('borda', () => setBorda(e.target.value))} className="campo">
                            {BORDAS.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                          </select>
                        </Campo>
                        <Campo rotulo="Largura da borda" un="mm" onFocus={() => setMudanca({ campo: 'larguraBorda', s: est.segundos, g: est.gramas })}>
                          <Num rotulo="Largura da borda" casas={0} v={larguraBorda} min={1} max={20} on={(v) => ajustar('larguraBorda', () => setLarguraBorda(v))} desativado={borda === 'no_brim'} />
                        </Campo>
                        <Grupo titulo="Modo especial" />
                        <Campo rotulo="Sequência de impressão"><select className="campo" disabled><option>Por camada</option></select></Campo>
                        <Campo rotulo="Vaso espiral" onFocus={() => setMudanca({ campo: 'vaso', s: est.segundos, g: est.gramas })}>
                          <input type="checkbox" checked={vaso} onChange={(e) => ajustar('vaso', () => setVaso(e.target.checked))} className="h-5 w-5 accent-[#1677FF]" />
                        </Campo>
                        <Grupo titulo="Textura Fuzzy" />
                        <Campo rotulo="Textura Fuzzy" onFocus={() => setMudanca({ campo: 'fuzzy', s: est.segundos, g: est.gramas })}><select className="campo" disabled><option>Nenhum</option></select></Campo>
                      </>
                    )}
                  </div>
                </>
              )}

              {/* O que mudou */}
              <div className="sticky bottom-0 border-t border-[#dcdfe3] bg-white p-4" aria-live="polite">
                {mudanca ? (
                  <div className="rounded-lg bg-[#eef5ff] p-3 text-[13px] leading-snug text-[#1f3b5c]">
                    <p className="font-semibold">O que esse ajuste faz</p>
                    <p className="mt-1">{EXPLICA[mudanca.campo]}</p>
                    {obj && delta && (
                      <p className="mt-2 font-key text-[12.5px]">
                        tempo {formatarTempo(mudanca.s)} → <b>{formatarTempo(est.segundos)}</b> ({sinal(est.segundos - mudanca.s)}{formatarTempo(Math.abs(est.segundos - mudanca.s)).replace(/^/, est.segundos < mudanca.s ? '−' : '')})
                        <br />
                        filamento {fmt(mudanca.g)} g → <b>{fmt(est.gramas)} g</b> ({sinal(est.gramas - mudanca.g)}{fmt(est.gramas - mudanca.g)} g)
                      </p>
                    )}
                    {obj && !delta && <p className="mt-2 text-[12px] text-[#5b7290]">Mude o valor e veja aqui o efeito no tempo e no filamento.</p>}
                  </div>
                ) : (
                  <p className="text-[12.5px] text-[#888]">Clique em um campo do Processo para ver o que ele faz e o efeito da mudança.</p>
                )}
              </div>
            </aside>

            {/* ------------- Cena 3D ------------- */}
            <div
              className="relative order-1 h-[62vh] min-h-[440px] lg:order-2 lg:h-[720px]"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) abrirStl(f);
              }}
            >
              <Cena
                malha={malha}
                balanco={!previa && temBalanco ? soTriangulos(malha, bal.triangulos) : null}
                suporte={suportes && temBalanco ? prismasSuporte(malha, bal.triangulos) : null}
                zCorte={previa ? camadas[camadaAtual - 1]?.z ?? null : null}
                contornos={previa ? camadas[camadaAtual - 1]?.contornos ?? [] : []}
                cor={cor}
                foraDaMesa={foraDaMesa}
                negativas={negativas}
                caminhos={caminhos}
                soCaminhos={previa}
                aoClicar={({ acertou, x, y, botao }) => {
                  setMenuExportar(false);
                  if (previa) return;
                  if (botao === 'esq') return setMenu(null), setSel(acertou ? 'objeto' : null), !acertou && setFerramenta(null);
                  if (acertou) setSel('objeto');
                  setMenu({ x: Math.max(4, x), y: Math.max(4, y), itens: acertou ? menuObjeto() : menuMesa() });
                }}
              />

              {/* Barra de ferramentas (ordem e dicas do ElegooSlicer) */}
              {!previa && (
                <div className="absolute left-1/2 top-2 z-10 flex max-w-[calc(100%-16px)] -translate-x-1/2 items-center gap-0.5 overflow-x-auto rounded-md bg-white/95 p-1 shadow">
                  <Ferr dica="Adicionar [Ctrl+I]" onClick={() => arquivoRef.current?.click()}><Upload className="h-5 w-5" /></Ferr>
                  <Ferr dica="Adicionar mesa" desativado><Grid3x3 className="h-5 w-5" /></Ferr>
                  <Ferr dica="Orientação automática" onClick={apoiarFace} desativado={!obj}><Wand2 className="h-5 w-5" /></Ferr>
                  <Ferr dica="Organizar todos os objetos [A]" onClick={() => obj && setObj({ ...obj, pos: { x: 0, y: 0 } })} desativado={!obj}><LayoutGrid className="h-5 w-5" /></Ferr>
                  <Ferr dica="Dividir em objetos" desativado><Puzzle className="h-5 w-5" /></Ferr>
                  <Ferr dica="Altura de Camada Variável" desativado><Layers className="h-5 w-5" /></Ferr>
                  <span className="mx-1 h-6 w-px shrink-0 bg-[#d0d4d9]" />
                  <Ferr dica="Mover [M]" ativo={ferramenta === 'mover'} onClick={() => abrirFerramenta('mover')} desativado={!obj}><Move className="h-5 w-5" /></Ferr>
                  <Ferr dica="Rotacionar [R]" ativo={ferramenta === 'rotacionar'} onClick={() => abrirFerramenta('rotacionar')} desativado={!obj}><RotateIcon /></Ferr>
                  <Ferr dica="Escala [S]" ativo={ferramenta === 'escala'} onClick={() => abrirFerramenta('escala')} desativado={!obj}><Scaling className="h-5 w-5" /></Ferr>
                  <Ferr dica="Apoiar face à superfície [F]" onClick={apoiarFace} desativado={!obj}><IconeApoiar /></Ferr>
                  <Ferr dica="Operações Booleanas [B]" desativado><Combine className="h-5 w-5" /></Ferr>
                  <Ferr dica="Pintura de Suportes [L]" desativado><PaintBucket className="h-5 w-5" /></Ferr>
                  <Ferr dica="Relevo [T]" ativo={ferramenta === 'relevo'} onClick={() => abrirFerramenta('relevo')} desativado={!obj}><Type className="h-5 w-5" /></Ferr>
                  <Ferr dica="Medir [U]" desativado><Ruler className="h-5 w-5" /></Ferr>
                </div>
              )}
              <input ref={arquivoRef} type="file" accept=".stl" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => e.target.files?.[0] && abrirStl(e.target.files[0])} />

              {/* Mesa vazia: dica de por onde começar */}
              {!obj && !menu && (
                <div className="pointer-events-none absolute inset-x-0 top-20 z-10 flex justify-center px-4">
                  <div className="pointer-events-auto max-w-md rounded-lg bg-white/95 p-4 text-[13.5px] shadow">
                    <p className="font-semibold">Mesa vazia</p>
                    <p className="mt-1 text-[#555]">Clique com o <b>botão direito</b> na mesa → <b>Adicionar Primitivo › Cubo</b> para começar do zero. Ou importe um .STL (Ctrl+I) / arraste o arquivo aqui.</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" onClick={(e) => (e.stopPropagation(), setMenu({ x: 40, y: 150, itens: menuMesa() }))} className="rounded bg-[#1677FF] px-3 py-1.5 text-[13px] font-semibold text-white">Abrir o menu da mesa</button>
                      <button type="button" onClick={() => arquivoRef.current?.click()} className="rounded border border-[#d0d4d9] px-3 py-1.5 text-[13px]">Importar .STL</button>
                    </div>
                    {erro && <p role="alert" className="mt-2 text-[13px] text-[#d33]">{erro}</p>}
                  </div>
                </div>
              )}

              {menu && <Menu x={menu.x} y={menu.y} itens={menu.itens} fechar={() => setMenu(null)} />}

              {/* Painéis das ferramentas */}
              {!previa && obj && ferramenta && (
                <div className="absolute right-2 top-16 z-10 w-[330px] max-w-[calc(100%-16px)] rounded-md bg-white p-3 text-[13.5px] shadow-lg" onClick={(e) => e.stopPropagation()}>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="font-semibold">{{ mover: 'Mover [M]', rotacionar: 'Rotacionar [R]', escala: 'Escala [S]', relevo: 'Relevo [T]' }[ferramenta]} · {parteSel ? (parteSel.tipo === 'texto' ? 'Texto em relevo' : `${parteSel.forma === 'cubo' ? 'Cubo' : 'Cilindro'}${parteSel.tipo === 'negativa' ? ' negativo' : ''}`) : obj.nome}</p>
                    <button type="button" aria-label="Fechar ferramenta" onClick={() => setFerramenta(null)} className="grid h-7 w-7 place-items-center rounded hover:bg-[#f0f1f3]">✕</button>
                  </div>
                  <p className="mb-1 text-[12px] text-[#888]">Coordenadas globais</p>

                  {ferramenta === 'mover' && (
                    <div className="space-y-1.5">
                      {(['x', 'y'] as const).map((e, i) => (
                        <Campo key={e} rotulo={`Posição ${e.toUpperCase()}`} un="mm">
                          <Num
                            rotulo={`Posição ${e.toUpperCase()}`}
                            v={(parteSel ? obj.pos[e] + parteSel[e] : obj.pos[e]) + MESA / 2}
                            min={0}
                            max={MESA}
                            on={(v) => (parteSel ? mudarParte(parteSel.id, { [e]: v - MESA / 2 - obj.pos[e] }) : setObj({ ...obj, pos: { ...obj.pos, [e]: v - MESA / 2 } }))}
                          />
                          <span className="sr-only">{i}</span>
                        </Campo>
                      ))}
                      <Campo rotulo="Posição Z" un="mm"><input readOnly value={fmt(parteSel ? altura : altura / 2)} className="campo" /></Campo>
                      <Explica>
                        {parteSel ? 'A peça anda junto com o objeto, mas pode ter posição própria. O centro do objeto está em ' + fmt(obj.pos.x + 128) + ', ' + fmt(obj.pos.y + 128) + '.' : 'A mesa vai de 0 a 256 mm; o centro é 128, 128. A peça precisa ficar inteira dentro da mesa, senão o fatiador não deixa fatiar.'}
                      </Explica>
                    </div>
                  )}

                  {ferramenta === 'rotacionar' && (
                    parteSel ? (
                      <Explica>No simulador, gire o objeto inteiro (selecione-o na mesa ou na lista de Objetos).</Explica>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-[12.5px] text-[#555]">Rotacionar (relativo): digite os graus e tecle Enter.</p>
                        <div className="grid grid-cols-3 gap-2">
                          {(['x', 'y', 'z'] as const).map((e) => (
                            <label key={e} className="block">
                              <span className="font-semibold" style={{ color: { x: '#e04040', y: '#30a030', z: '#3060e0' }[e] }}>{e.toUpperCase()}</span>
                              <Num rotulo={`Rotacionar ${e.toUpperCase()} (graus)`} v={0} min={-360} max={360} on={(v) => girar(e, v)} />
                            </label>
                          ))}
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-[12.5px]">
                          {(['x', 'y', 'z'] as const).map((e) => (
                            <button key={e} type="button" onClick={() => girar(e, 90)} className="h-8 rounded border border-[#d0d4d9] hover:bg-[#f0f1f3]">+90° {e.toUpperCase()}</button>
                          ))}
                        </div>
                        <Explica>Procure a posição em que nada fica no ar (vermelho). Para deitar rápido: Apoiar face à superfície (F).</Explica>
                      </div>
                    )
                  )}

                  {ferramenta === 'escala' && (() => {
                    const alvo = parteSel && parteSel.tipo !== 'texto' ? parteSel : null;
                    if (parteSel?.tipo === 'texto')
                      return <Explica>O tamanho do texto se muda no Relevo [T]: Altura (tamanho das letras) e Profundidade.</Explica>;
                    const atual = alvo ? [alvo.sx, alvo.sy, alvo.sz] : obj.tam;
                    const orig = alvo ? [12.8, 12.8, 12.8] : obj.base.tipo === 'primitivo' ? TAMANHO_PRIMITIVO[obj.base.forma] : obj.tam;
                    const setEixo = (i: number, mm: number) => {
                      if (!alvo) return escalar(i, mm);
                      const t = [alvo.sx, alvo.sy, alvo.sz];
                      const novo = uniforme ? t.map((v) => (v * mm) / t[i]) : t.map((v, k) => (k === i ? mm : v));
                      mudarParte(alvo.id, { sx: novo[0], sy: novo[1], sz: novo[2] });
                    };
                    return (
                      <div className="space-y-1.5">
                        <div className="grid grid-cols-[70px_1fr_1fr_1fr] items-center gap-1.5 text-center text-[12.5px]">
                          <span />
                          <span className="font-semibold text-[#e04040]">X</span>
                          <span className="font-semibold text-[#30a030]">Y</span>
                          <span className="font-semibold text-[#3060e0]">Z</span>
                          <span className="text-left">Escala %</span>
                          {[0, 1, 2].map((i) => (
                            <Num key={`e${i}`} rotulo={`Escala ${'XYZ'[i]} em %`} v={(atual[i] / orig[i]) * 100} min={1} max={10000} on={(v) => setEixo(i, (orig[i] * v) / 100)} />
                          ))}
                          <span className="text-left">Tamanho mm</span>
                          {[0, 1, 2].map((i) => (
                            <Num key={`t${i}`} rotulo={`Tamanho ${'XYZ'[i]} em mm`} v={atual[i]} min={0.2} max={MESA} on={(v) => setEixo(i, v)} desativado={!!alvo && alvo.tipo === 'negativa' && i === 2} />
                          ))}
                        </div>
                        <label className="mt-1 flex items-center gap-2">
                          <input type="checkbox" checked={uniforme} onChange={(e) => setUniforme(e.target.checked)} className="h-4 w-4 accent-[#1677FF]" />
                          Escala uniforme
                        </label>
                        <Explica>
                          {uniforme
                            ? 'Com “Escala uniforme” marcada, mudar um eixo muda os três na mesma proporção. Desmarque para dar medidas diferentes a cada eixo (ex.: 50 × 22 × 3,2 mm).'
                            : 'Cada eixo com sua medida. X = comprimento, Y = largura, Z = altura (espessura).'}
                          {alvo?.tipo === 'negativa' && ' A peça negativa atravessa a peça inteira no simulador (Z automático).'}
                        </Explica>
                      </div>
                    );
                  })()}

                  {ferramenta === 'relevo' && parteSel?.tipo === 'texto' && (
                    <div className="space-y-1.5">
                      <textarea
                        value={parteSel.texto}
                        maxLength={24}
                        rows={2}
                        aria-label="Texto em relevo"
                        onChange={(e) => mudarParte(parteSel.id, { texto: e.target.value })}
                        className="w-full resize-none rounded border border-[#d0d4d9] p-2 text-[20px] leading-tight outline-none focus:border-[#1677FF]"
                      />
                      <Campo rotulo="Fonte" largo>
                        <select className="campo" disabled><option>Helvetiker (simulador)</option></select>
                        <button type="button" aria-pressed={parteSel.negrito} onClick={() => mudarParte(parteSel.id, { negrito: !parteSel.negrito })} className={`h-7 w-7 shrink-0 rounded font-bold ${parteSel.negrito ? 'bg-[#1677FF] text-white' : 'border border-[#d0d4d9]'}`}>B</button>
                      </Campo>
                      <Campo rotulo="Altura" un="mm"><Num rotulo="Altura do texto" casas={1} v={parteSel.altura} min={2} max={60} on={(v) => mudarParte(parteSel.id, { altura: v })} /></Campo>
                      <Campo rotulo="Profundidade" un="mm"><Num rotulo="Profundidade do texto" v={parteSel.profundidade} min={0.2} max={10} on={(v) => mudarParte(parteSel.id, { profundidade: v })} /></Campo>
                      <Campo rotulo="Posição X" un="mm"><Num rotulo="Posição X do texto" casas={1} v={parteSel.x} min={-120} max={120} on={(v) => mudarParte(parteSel.id, { x: v })} /></Campo>
                      <Campo rotulo="Posição Y" un="mm"><Num rotulo="Posição Y do texto" casas={1} v={parteSel.y} min={-120} max={120} on={(v) => mudarParte(parteSel.id, { y: v })} /></Campo>
                      <p className="pt-1 text-[12.5px] text-[#555]">Operação</p>
                      <div className="flex gap-4">
                        <label className="flex items-center gap-1.5"><input type="radio" checked readOnly className="accent-[#1677FF]" /> Unir</label>
                        <label className="flex items-center gap-1.5 text-[#aaa]" title="Gravar baixo-relevo: só no ElegooSlicer"><input type="radio" disabled /> Cortar</label>
                      </div>
                      {parteSel.texto !== limparTexto(parteSel.texto) && <Explica>Acentos somem no simulador (a fonte 3D daqui não tem). No ElegooSlicer eles funcionam, com a fonte que você escolher.</Explica>}
                      <Explica>Altura = tamanho das letras (9 mm é o padrão do ElegooSlicer). Profundidade = quanto o texto sobe: 1 mm são 5 camadas de 0,2 mm. Letras com menos de 5 mm perdem detalhe.</Explica>
                    </div>
                  )}
                </div>
              )}

              {/* Caixa de informações (canto inferior direito, como no app) */}
              {!previa && obj && sel !== null && (
                <div className="pointer-events-none absolute bottom-2 right-2 z-10 hidden w-[300px] rounded-md border-l-4 border-[#1677FF] bg-white/95 p-3 text-[12.5px] leading-relaxed shadow sm:block">
                  {parteSel ? (
                    <>
                      <p>Nome da peça: {parteSel.tipo === 'texto' ? 'Texto em relevo' : `${parteSel.forma === 'cubo' ? 'Cubo' : 'Cilindro'}${parteSel.tipo === 'negativa' ? ' (negativa)' : ''}`}</p>
                      {parteSel.tipo !== 'texto' && <p>Tamanho: {fmt(parteSel.sx)} x {fmt(parteSel.sy)} x {fmt(parteSel.tipo === 'negativa' ? altura : parteSel.sz)} mm</p>}
                      {ignorada(parteSel.id) && <p className="text-[#b45309]">⚠ Precisa ficar inteira dentro do objeto (primitivo) para recortar.</p>}
                    </>
                  ) : (
                    <>
                      <p>Nome do objeto: {obj.nome}</p>
                      <p>Tamanho: {fmt(dims[0])} x {fmt(dims[1])} x {fmt(dims[2])} mm</p>
                      <p>Volume: {fmt(volumeMalha(malha), 1)} mm3</p>
                      <p>Triângulos: {(malha.length / 9).toLocaleString('pt-BR')}</p>
                    </>
                  )}
                </div>
              )}

              {/* Selos de estado */}
              {!previa && obj && (temBalanco || foraDaMesa) && (
                <div className="pointer-events-none absolute bottom-2 left-2 z-10 flex max-w-[60%] flex-col gap-1.5">
                  {temBalanco && <span className="rounded bg-[#d33] px-2 py-1 text-[12px] font-semibold text-white">{suportes ? 'Suporte ativado nas partes no ar' : 'Partes no ar (vermelho): apoie outra face ou ative o suporte'}</span>}
                  {foraDaMesa && <span className="rounded bg-[#d33] px-2 py-1 text-[12px] font-semibold text-white">Objeto fora da área de impressão</span>}
                </div>
              )}
              {aviso && <p role="status" className="absolute left-1/2 top-16 z-20 max-w-[90%] -translate-x-1/2 rounded bg-black/80 px-3 py-1.5 text-center text-[13px] text-white">{aviso}</p>}
              {fatiando && (
                <div className="absolute inset-x-0 bottom-0 z-20 h-1 overflow-hidden bg-[#1677FF]/20"><div className="h-full w-1/2 animate-[fatiando_0.9s_linear] bg-[#1677FF]" /></div>
              )}

              {/* Pré-visualizar: tabela Tipo de Linha + Estimativa Total, controle de camadas e vista da camada */}
              {modo === 'previa' && !fatiado && obj && (
                <div className="absolute inset-0 z-20 grid place-items-center bg-white/60">
                  <div className="rounded-lg bg-white p-4 text-center shadow-lg">
                    <p className="font-semibold">Algo mudou depois do fatiamento.</p>
                    <button type="button" onClick={fatiar} className="mt-3 rounded bg-[#1677FF] px-4 py-2 font-semibold text-white">Fatiar Mesa de novo</button>
                  </div>
                </div>
              )}
              {previa && (
                <>
                  <div className="absolute left-2 top-2 z-10 max-h-[calc(100%-16px)] w-[330px] max-w-[calc(100%-90px)] overflow-y-auto rounded-md bg-[#f6f6f6]/95 p-3 text-[12px] shadow">
                    <p className="mb-1.5 flex items-center gap-1 text-[13px] font-semibold"><ChevronDown className="h-3.5 w-3.5" /> Tipo de Linha</p>
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-[11.5px] text-[#666]">
                          <th className="font-semibold">Tipo de Linha</th>
                          <th className="text-right font-semibold">Tempo</th>
                          <th className="text-right font-semibold">%</th>
                          <th className="text-right font-semibold">Uso</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(Object.keys(NOME_LINHA) as Linha[])
                          .filter((k) => est.porTipo[k].s > 0.5)
                          .map((k) => (
                            <tr key={k}>
                              <td className="py-0.5"><span className="mr-1.5 inline-block h-2.5 w-2.5 align-middle" style={{ background: COR_LINHA[k] }} />{NOME_LINHA[k]}</td>
                              <td className="text-right font-key">{formatarTempo(est.porTipo[k].s)}</td>
                              <td className="text-right font-key">{fmt((est.porTipo[k].s / est.segundos) * 100, 1)}</td>
                              <td className="text-right font-key">{k === 'deslocamento' ? '' : `${fmt((est.porTipo[k].vol / 1000) * 1.25)}g`}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                    <p className="mt-2 border-t border-[#ddd] pt-2 text-[13px] font-semibold">Estimativa Total</p>
                    <dl className="grid grid-cols-[1fr_auto] gap-x-3 font-key text-[12px]">
                      <dt>Filamento Total:</dt><dd className="text-right">{fmt(est.metros)} m · {fmt(est.gramas)} g</dd>
                      <dt>Tempo de Preparo:</dt><dd className="text-right">{TEMPO_PREPARO}s</dd>
                      <dt>Tempo de Impressão do Modelo:</dt><dd className="text-right">{formatarTempo(est.segundos)}</dd>
                      <dt>Tempo total:</dt><dd className="text-right font-bold">{formatarTempo(est.segundos + TEMPO_PREPARO)}</dd>
                    </dl>
                  </div>
                  <div className="absolute bottom-4 right-3 top-4 z-10 flex w-14 flex-col items-center rounded-md bg-white/95 py-2 shadow">
                    <span className="font-key text-[11px] font-bold">{camadaAtual}</span>
                    <span className="font-key text-[10px] text-[#888]">{fmt(camadas[camadaAtual - 1]?.z ?? 0)}</span>
                    <input
                      type="range"
                      aria-label={`Camada ${camadaAtual} de ${camadas.length}`}
                      min={1}
                      max={camadas.length}
                      value={camadaAtual}
                      onChange={(e) => (setCamadaVista(Number(e.target.value)), marcar('previa'))}
                      className="my-2 flex-1 cursor-pointer accent-[#1677FF] [direction:rtl] [writing-mode:vertical-lr]"
                    />
                    <span className="font-key text-[10px] text-[#888]">1 · {fmt(h1)}</span>
                  </div>
                  <div className="absolute bottom-3 right-20 z-10 hidden h-[200px] w-[270px] overflow-hidden rounded-md shadow-lg md:block">
                    <CorteCamada contornos={camadas[camadaAtual - 1]?.contornos ?? []} caixa={bb} paredes={vaso ? 1 : paredes} preenchimento={vaso ? 0 : preench / 100} padrao={padrao} camada={camadaAtual} total={camadas.length} solida={tipoCamada(camadaAtual - 1)} />
                  </div>
                  {temBalanco && !suportes && (
                    <div className="absolute bottom-3 left-2 z-10 max-w-[calc(100%-110px)] rounded-md border-l-4 border-[#f59e0b] bg-white p-2.5 text-[12.5px] shadow md:max-w-[330px]">
                      <b>Aviso:</b> Parece que o objeto {obj?.nome} tem regiões flutuantes. Por favor, reoriente o objeto ou habilite a geração de suporte.
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dcdfe3] bg-[#fafbfc] px-4 py-2.5 text-[12.5px] text-[#555]">
            <p className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 shrink-0" /> Simulador didático. Tempo e filamento calibrados com o ElegooSlicer (diferença de até ≈ 12%); o G-code final é gerado lá.</p>
            <p className="font-key text-[12px]">mesa 256 × 256 mm · bico 0,4 mm</p>
          </div>
        </div>
      </section>

      <SecaoViva aria-labelledby="t-rolo" className="px-4 py-20 sm:px-8">
        <div className="mx-auto max-w-[1240px]">
          <TituloSecao
            id="t-rolo"
            rotulo="Calculadora do rolo"
            titulo="Quanto de um rolo de 1 kg a sua impressão vai gastar?"
            texto="Rolos comerciais vêm por peso. Com a densidade do material e o diâmetro do fio dá para saber quantos metros há no carretel, quanto cada peça consome e quantas peças a turma consegue imprimir."
            cor="var(--wb-orange)"
          />
          <div className="mt-10">
            <CalculadoraRolo gramasSimulador={obj ? est.gramas : null} />
          </div>
        </div>
      </SecaoViva>

      <SecaoViva aria-labelledby="t-fatiadores" className="px-4 pb-16 sm:px-8">
        <div className="mx-auto max-w-[1240px]">
          <TituloSecao id="t-fatiadores" rotulo="Na bancada" titulo="Abra o projeto baixado no fatiador de verdade." cor="var(--wb-green)" />
          <div className="mt-6">
            <Dica titulo="Como usar o .3MF do simulador">
              No ElegooSlicer: Arquivo → Abrir projeto (ou arraste o arquivo). A peça aparece na mesa e, em Processo › Objetos, o chaveiro vem com os ajustes que você escolheu aqui. Confira, clique em Fatiar Mesa e depois em Exportar arquivo G-code ou Imprimir.
            </Dica>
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

const RotateIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M20 12a8 8 0 1 1-2.3-5.6" strokeDasharray="3 2" />
    <path d="M20 4v4h-4" />
    <rect x="9" y="9" width="6" height="6" rx="1" />
  </svg>
);

/** Ícone de "Apoiar face à superfície": losango encostando a face na mesa */
const IconeApoiar: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M12 3 20 11 13 18 5 10Z" />
    <path d="M3 21h18" />
  </svg>
);

