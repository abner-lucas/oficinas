/**
 * Fatiamento didático: corta a peça em camadas e estima, por "Tipo de Linha", quanto
 * plástico e quanto tempo vai em cada coisa — como a tabela da Pré-visualizar do ElegooSlicer.
 *
 * As velocidades são vazões efetivas (mm³/s) calibradas com o próprio ElegooSlicer 1.3, perfil
 * 0.20mm Standard da Centauri Carbon, em duas peças: o cubo de calibração do app (lá: 29m53s, 11,87 g)
 * e o chaveiro 50 × 22 × 3,2 mm feito neste simulador (lá: 5m48s, 3,02 g).
 * É ordem de grandeza, não o caminho exato do bico.
 */
import { contornos } from './malha.ts';

export const LARGURA = 0.42; // mm, bico 0.4
export const DENSIDADE_PLA = 1.25; // g/cm³ (perfil Elegoo PLA @ECC)
const SECAO = Math.PI * 0.875 ** 2; // mm² do filamento 1,75 mm

export type Linha = 'externo' | 'interno' | 'preenchimento' | 'solido' | 'superior' | 'inferior' | 'suporte' | 'saia' | 'borda' | 'personalizado' | 'deslocamento';

/** Vazão efetiva por tipo (mm³/s) e tempo fixo de deslocamento por camada (s) */
const VAZAO: Record<Exclude<Linha, 'deslocamento' | 'personalizado'>, number> = {
  externo: 5.6,
  interno: 8.7,
  preenchimento: 9.5,
  solido: 9.5,
  superior: 3.7,
  inferior: 3.1,
  suporte: 6,
  saia: 3,
  borda: 3,
};
const VAZAO_1A_CAMADA = 3.5; // a primeira camada é impressa devagar (50 mm/s)
const DESLOC_POR_CAMADA = 2.1;
// Linha de limpeza do G-code inicial ("Personalizado" na tabela): igual nas duas peças medidas
const LIMPEZA = { vol: 104, s: 14 };
export const TEMPO_PREPARO = 8; // s (aquecer e nivelar, como o resumo do fatiador mostra)

export type Ajustes = {
  h: number; // altura da camada
  h1: number; // altura da primeira camada
  paredes: number;
  topo: number;
  base: number;
  preenchimento: number; // 0..1
  suporte: boolean;
  volumeSobBalancos: number; // mm³ de ar sob as partes em balanço
  vaso: boolean; // vaso espiral: só a parede externa, sem topo nem preenchimento
  saia: number; // voltas da saia
  borda: number; // largura da borda (mm); 0 = sem borda
};

/** Alturas do topo de cada camada (a primeira pode ser diferente das outras) */
export function alturasCamadas(H: number, h: number, h1: number): number[] {
  if (H <= 0) return [];
  const zs = [Math.min(h1, H)];
  while (zs[zs.length - 1] < H - 1e-6) zs.push(Math.min(H, zs[zs.length - 1] + h));
  return zs;
}

const dentro = (px: number, py: number, p: number[]) => {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const yi = p[i + 1], yj = p[j + 1];
    if (yi > py !== yj > py && px < ((p[j] - p[i]) * (py - yi)) / (yj - yi) + p[i]) c = !c;
  }
  return c;
};

/** Perímetro total e área preenchida (furos descontados pela regra par-ímpar) de uma camada */
export function medirCamada(polys: number[][]) {
  let perimetro = 0, area = 0;
  polys.forEach((p, k) => {
    let a = 0;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      a += p[j] * p[i + 1] - p[i] * p[j + 1];
      perimetro += Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1]);
    }
    const profundidade = polys.filter((q, m) => m !== k && dentro(p[0], p[1], q)).length;
    area += (profundidade % 2 ? -1 : 1) * Math.abs(a / 2);
  });
  return { perimetro, area: Math.max(0, area) };
}

export type Camada = { z: number; h: number; contornos: number[][]; perimetro: number; area: number };

/** Corta a malha no meio de cada camada */
export function cortarCamadas(malha: ArrayLike<number>, H: number, h: number, h1: number): Camada[] {
  const zs = alturasCamadas(H, h, h1);
  return zs.map((z, i) => {
    const hi = i === 0 ? zs[0] : z - zs[i - 1];
    const c = contornos(malha, z - hi / 2);
    return { z, h: hi, contornos: c, ...medirCamada(c) };
  });
}

export type Resultado = {
  porTipo: Record<Linha, { vol: number; s: number }>;
  volume: number;
  gramas: number;
  metros: number;
  segundos: number;
};

export function estimarCamadas(camadas: Camada[], a: Ajustes): Resultado {
  const porTipo = Object.fromEntries(
    (['externo', 'interno', 'preenchimento', 'solido', 'superior', 'inferior', 'suporte', 'saia', 'borda', 'personalizado', 'deslocamento'] as Linha[]).map((k) => [k, { vol: 0, s: 0 }])
  ) as Resultado['porTipo'];
  const n = camadas.length;
  const A = (i: number) => (i < 0 || i >= n ? 0 : camadas[i].area);
  const paredes = a.vaso ? 1 : a.paredes;
  const topo = a.vaso ? 0 : a.topo;
  const somar = (tipo: Exclude<Linha, 'deslocamento' | 'personalizado'>, vol: number, i: number) => {
    if (vol <= 0) return;
    porTipo[tipo].vol += vol;
    porTipo[tipo].s += vol / (i === 0 ? Math.min(VAZAO_1A_CAMADA, VAZAO[tipo]) : VAZAO[tipo]);
  };

  camadas.forEach((c, i) => {
    if (c.area <= 0) return;
    const { perimetro: L, area: Ai, h: hi } = c;
    const ext = Math.min(Ai, L * LARGURA);
    const int = Math.min(Ai - ext, (paredes - 1) * L * LARGURA);
    somar('externo', ext * hi, i);
    somar('interno', Math.max(0, int) * hi, i);
    const miolo = Math.max(0, Ai - ext - Math.max(0, int));
    if (!miolo) return;
    const f = miolo / Ai;
    // Região sólida: o que fica exposto até `topo` camadas acima ou `base` camadas abaixo
    let minCima = Infinity, minBaixo = Infinity;
    for (let k = 1; k <= topo; k++) minCima = Math.min(minCima, A(i + k));
    for (let k = 1; k <= a.base; k++) minBaixo = Math.min(minBaixo, A(i - k));
    const solidoCima = topo ? Math.max(0, Ai - minCima) : 0;
    const solidoBaixo = a.base ? Math.max(0, Ai - minBaixo) : 0;
    const superior = topo ? Math.max(0, Ai - A(i + 1)) * f : 0;
    const inferior = i === 0 ? miolo : 0;
    const solido = Math.max(0, Math.max(solidoCima, solidoBaixo) * f - superior - inferior);
    const resto = Math.max(0, miolo - superior - inferior - solido);
    somar('superior', superior * hi, i);
    somar('inferior', inferior * hi, i);
    somar('solido', solido * hi, i);
    if (!a.vaso) somar('preenchimento', resto * a.preenchimento * hi, i);
  });

  if (a.suporte) somar('suporte', a.volumeSobBalancos * 0.15, 1);
  if (n) {
    const L0 = camadas[0].perimetro;
    // Saia: volta afastada 3 mm da peça; borda: faixa colada na peça na 1ª camada
    somar('saia', a.saia * (L0 + 2 * Math.PI * 3) * LARGURA * camadas[0].h, 0);
    somar('borda', a.borda * L0 * camadas[0].h, 0);
    porTipo.deslocamento.s = n * DESLOC_POR_CAMADA;
    porTipo.personalizado = { ...LIMPEZA };
  }

  const volume = Object.values(porTipo).reduce((s, t) => s + t.vol, 0);
  const segundos = Object.values(porTipo).reduce((s, t) => s + t.s, 0);
  return { porTipo, volume, gramas: (volume / 1000) * DENSIDADE_PLA, metros: volume / SECAO / 1000, segundos };
}

export function formatarTempo(seg: number) {
  const s = Math.round(seg);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}h${String(m).padStart(2, '0')}m` : m ? `${m}m${String(r).padStart(2, '0')}s` : `${r}s`;
}
