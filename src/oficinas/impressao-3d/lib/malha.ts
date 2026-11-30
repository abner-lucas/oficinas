/**
 * Geometria pura da peça (sem three.js), para poder testar no Node.
 * A malha é uma lista de triângulos soltos: [x,y,z, x,y,z, x,y,z, ...] em milímetros, eixo Z para cima.
 */
export type Malha = ArrayLike<number>;
export type Vec3 = [number, number, number];

export function caixa(p: Malha): { min: Vec3; max: Vec3 } {
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const v = p[i + k];
      if (v < min[k]) min[k] = v;
      if (v > max[k]) max[k] = v;
    }
  }
  return { min, max };
}

/** Percorre os triângulos entregando vértices, normal unitária e área */
function cadaTriangulo(p: Malha, f: (a: Vec3, b: Vec3, c: Vec3, n: Vec3, area: number) => void) {
  for (let i = 0; i + 8 < p.length; i += 9) {
    const a: Vec3 = [p[i], p[i + 1], p[i + 2]];
    const b: Vec3 = [p[i + 3], p[i + 4], p[i + 5]];
    const c: Vec3 = [p[i + 6], p[i + 7], p[i + 8]];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-12) continue;
    f(a, b, c, [nx / len, ny / len, nz / len], len / 2);
  }
}

/** Volume em mm³ (soma de tetraedros com a origem; malha fechada) */
export function volume(p: Malha): number {
  let v = 0;
  for (let i = 0; i + 8 < p.length; i += 9) {
    v +=
      p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) -
      p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) +
      p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
  }
  return Math.abs(v / 6);
}

export function area(p: Malha): number {
  let s = 0;
  cadaTriangulo(p, (_a, _b, _c, _n, ar) => (s += ar));
  return s;
}

/**
 * Balanços: faces viradas para baixo cuja inclinação em relação à horizontal é menor que o
 * limite (como o "Ângulo de limite" do suporte no fatiador) e que não estão apoiadas na mesa.
 * Devolve a área projetada e o volume de ar embaixo delas.
 */
export function balancos(p: Malha, limiteGraus = 45) {
  const zMesa = caixa(p).min[2];
  const corte = -Math.cos((limiteGraus * Math.PI) / 180);
  let areaProjetada = 0;
  let volumeAbaixo = 0;
  const triangulos: number[] = [];
  let idx = 0;
  cadaTriangulo(p, (a, b, c, n, ar) => {
    const zMin = Math.min(a[2], b[2], c[2]);
    if (n[2] < corte && zMin > zMesa + 0.2) {
      const proj = ar * -n[2];
      areaProjetada += proj;
      volumeAbaixo += proj * ((a[2] + b[2] + c[2]) / 3 - zMesa);
      triangulos.push(idx);
    }
    idx++;
  });
  return { areaProjetada, volumeAbaixo, triangulos };
}

/**
 * "Deitar na face plana": acha a maior face plana que encosta por fora na peça
 * (o plano de apoio) e devolve a normal dela. Girar essa normal para (0,0,-1) deita a peça.
 */
export function normalDeitar(p: Malha): Vec3 {
  const grupos = new Map<string, { n: Vec3; area: number; d: number }>();
  cadaTriangulo(p, (a, _b, _c, n, ar) => {
    const d = n[0] * a[0] + n[1] * a[1] + n[2] * a[2];
    // Agrupa por normal E por plano: faces paralelas em alturas diferentes não somam
    const chave = `${n.map((x) => Math.round(x * 200)).join(',')}|${Math.round(d * 5)}`;
    const g = grupos.get(chave);
    if (g) g.area += ar;
    else grupos.set(chave, { n, area: ar, d });
  });
  let melhor: { n: Vec3; area: number } = { n: [0, 0, -1], area: -1 };
  for (const g of grupos.values()) {
    if (g.area <= melhor.area) continue;
    // Só vale se nenhum vértice passa para fora desse plano (é um plano de apoio)
    let maior = -Infinity;
    for (let i = 0; i < p.length; i += 3) {
      const d = g.n[0] * p[i] + g.n[1] * p[i + 1] + g.n[2] * p[i + 2];
      if (d > maior) maior = d;
    }
    if (maior <= g.d + 0.05) melhor = g;
  }
  return melhor.n;
}

/**
 * Corta a malha no plano z e devolve os contornos fechados [x0,y0,x1,y1,...].
 * É o que o fatiador faz em cada camada antes de traçar paredes e preenchimento.
 */
export function contornos(p: Malha, z: number): number[][] {
  const zc = z + 1e-4; // evita cair exatamente sobre um vértice
  const segs: number[] = [];
  for (let i = 0; i + 8 < p.length; i += 9) {
    const pts: number[] = [];
    for (const [s, e] of [[0, 3], [3, 6], [6, 0]]) {
      const z1 = p[i + s + 2], z2 = p[i + e + 2];
      if ((z1 - zc) * (z2 - zc) < 0) {
        const t = (zc - z1) / (z2 - z1);
        pts.push(p[i + s] + t * (p[i + e] - p[i + s]), p[i + s + 1] + t * (p[i + e + 1] - p[i + s + 1]));
      }
    }
    if (pts.length === 4) segs.push(...pts);
  }
  // Encadeia segmentos pelas pontas (chave arredondada a 1 µm)
  const k = (x: number, y: number) => `${Math.round(x * 1000)},${Math.round(y * 1000)}`;
  const mapa = new Map<string, number[]>();
  const nSeg = segs.length / 4;
  for (let s = 0; s < nSeg; s++) {
    for (const ponta of [0, 2]) {
      const key = k(segs[s * 4 + ponta], segs[s * 4 + ponta + 1]);
      const l = mapa.get(key);
      if (l) l.push(s);
      else mapa.set(key, [s]);
    }
  }
  const usado = new Uint8Array(nSeg);
  const saida: number[][] = [];
  for (let s0 = 0; s0 < nSeg; s0++) {
    if (usado[s0]) continue;
    usado[s0] = 1;
    const laco = [segs[s0 * 4], segs[s0 * 4 + 1]];
    let x = segs[s0 * 4 + 2], y = segs[s0 * 4 + 3];
    for (let guarda = 0; guarda < nSeg; guarda++) {
      laco.push(x, y);
      const prox = (mapa.get(k(x, y)) ?? []).find((s) => !usado[s]);
      if (prox === undefined) break;
      usado[prox] = 1;
      const mesmo = k(segs[prox * 4], segs[prox * 4 + 1]) === k(x, y);
      x = segs[prox * 4 + (mesmo ? 2 : 0)];
      y = segs[prox * 4 + (mesmo ? 3 : 1)];
    }
    if (laco.length >= 6) saida.push(laco);
  }
  return saida;
}
