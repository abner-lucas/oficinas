/**
 * Linha do tempo da impressora animada (coordenadas do SVG, sem React).
 * Gera os movimentos de uma impressão de verdade: deslocamento (sem plástico),
 * extrusão (o bico deixa o fio onde passa) e descida da mesa a cada camada.
 */
export const BICO_Y = 102; // ponta do bico (fixa: numa CoreXY quem desce é a mesa)
export const ALT_CAMADA = 3.4;
const V_EXTRUSAO = 120; // px/s
const V_DESLOC = 420; // px/s
const T_DESCIDA = 0.28; // s por camada
const T_PAUSA = 1.6; // peça pronta
const T_VOLTA = 1.1; // mesa volta e a peça some

/** Trechos com plástico em cada camada: corpo do chaveiro e, no topo, os blocos do relevo */
export const CAMADAS: [number, number][][] = [
  ...Array.from({ length: 8 }, () => [[80, 224]] as [number, number][]),
  ...Array.from({ length: 3 }, () => [[100, 124], [136, 160], [172, 196], [206, 218]] as [number, number][]),
];

type Mov =
  | { tipo: 'desloc' | 'extrusao'; camada: number; de: number; ate: number; t0: number; dur: number }
  | { tipo: 'descida'; camada: number; t0: number; dur: number };

function montar() {
  const movs: Mov[] = [];
  let t = 0;
  let x = 80;
  CAMADAS.forEach((trechos, c) => {
    const ida = c % 2 === 0;
    const ordem = ida ? trechos : [...trechos].reverse().map(([a, b]) => [b, a] as [number, number]);
    for (const [a, b] of ordem) {
      if (Math.abs(a - x) > 0.01) {
        const dur = Math.abs(a - x) / V_DESLOC;
        movs.push({ tipo: 'desloc', camada: c, de: x, ate: a, t0: t, dur });
        t += dur;
      }
      const dur = Math.abs(b - a) / V_EXTRUSAO;
      movs.push({ tipo: 'extrusao', camada: c, de: a, ate: b, t0: t, dur });
      t += dur;
      x = b;
    }
    if (c < CAMADAS.length - 1) {
      movs.push({ tipo: 'descida', camada: c, t0: t, dur: T_DESCIDA });
      t += T_DESCIDA;
    }
  });
  return { movs, tImpressao: t, xFinal: x };
}

const { movs: MOVS, tImpressao: T_IMPRESSAO, xFinal: X_FINAL } = montar();
export const DURACAO_CICLO = T_IMPRESSAO + T_PAUSA + T_VOLTA;

export type Estado = {
  cabecoteX: number;
  /** topo da mesa (y no SVG) */
  mesaY: number;
  /** trechos já depositados por camada (x0 < x1) */
  depositado: [number, number][][];
  extrudindo: boolean;
  /** comprimento total de fio já depositado (gira o carretel) */
  consumido: number;
  /** opacidade da peça (some no fim do ciclo) */
  pecaOpacidade: number;
};

const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
const mesaDa = (c: number) => BICO_Y + (c + 1) * ALT_CAMADA;

export function estadoEm(tempo: number): Estado {
  const t = ((tempo % DURACAO_CICLO) + DURACAO_CICLO) % DURACAO_CICLO;
  const depositado: [number, number][][] = CAMADAS.map(() => []);
  let consumido = 0;
  let cabecoteX = 80;
  let mesaY = mesaDa(0);
  let extrudindo = false;

  for (const m of MOVS) {
    if (t < m.t0) break;
    const u = Math.min(1, (t - m.t0) / m.dur);
    if (m.tipo === 'descida') {
      mesaY = mesaDa(m.camada) + ease(u) * ALT_CAMADA;
      continue;
    }
    const x = m.de + (m.ate - m.de) * (m.tipo === 'desloc' ? ease(u) : u);
    cabecoteX = x;
    mesaY = mesaDa(m.camada);
    if (m.tipo === 'extrusao') {
      depositado[m.camada].push([Math.min(m.de, x), Math.max(m.de, x)]);
      consumido += Math.abs(x - m.de);
      extrudindo = u < 1;
    } else extrudindo = false;
  }

  let pecaOpacidade = 1;
  if (t > T_IMPRESSAO + T_PAUSA) {
    // Volta: cabeçote para o início, mesa sobe, peça pronta some
    const u = ease((t - T_IMPRESSAO - T_PAUSA) / T_VOLTA);
    cabecoteX = X_FINAL + (80 - X_FINAL) * u;
    mesaY = mesaDa(CAMADAS.length - 1) + (mesaDa(0) - mesaDa(CAMADAS.length - 1)) * u;
    pecaOpacidade = 1 - u;
    extrudindo = false;
  }
  return { cabecoteX, mesaY, depositado, extrudindo, consumido, pecaOpacidade };
}

/** Quadro final (para quem pede menos movimento) */
export const ESTADO_FINAL = () => estadoEm(T_IMPRESSAO + 0.01);
