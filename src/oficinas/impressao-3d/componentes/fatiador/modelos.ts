import * as THREE from 'three';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import fonteNegrito from 'three/examples/fonts/helvetiker_bold.typeface.json';
import fonteNormal from 'three/examples/fonts/helvetiker_regular.typeface.json';

export type ModeloId = 'chaveiro' | 'suporte' | 'engrenagem' | 'arquivo';

export type Modelo = {
  id: ModeloId;
  nome: string;
  desc: string;
  /** Rotação "errada" de propósito, como muitos .STL chegam */
  inicial: [number, number, number];
  textoX: number; // deslocamento sugerido do texto (fugir do furo)
};

export const MODELOS: Modelo[] = [
  { id: 'chaveiro', nome: 'Chaveiro / tag', desc: '50 × 22 × 3,2 mm com furo para argola. Chega em pé: deite antes de fatiar.', inicial: [Math.PI / 2, 0, 0], textoX: 5 },
  { id: 'suporte', nome: 'Suporte de celular', desc: 'Chega na posição de uso. A haste a 37° passa no ângulo de limite padrão (30°): gire 90° em X e veja o vermelho aparecer.', inicial: [Math.PI / 2, 0, 0], textoX: 0 },
  { id: 'engrenagem', nome: 'Engrenagem Ø 44 mm', desc: 'Chega rolando de lado. Deitada, fica estável e sem suporte.', inicial: [0, Math.PI / 2, 0], textoX: 0 },
];

/** Converte para lista de triângulos soltos, centrada na origem */
function paraMalha(g: THREE.BufferGeometry): Float32Array {
  const s = g.index ? g.toNonIndexed() : g;
  s.computeBoundingBox();
  const c = new THREE.Vector3();
  s.boundingBox!.getCenter(c);
  s.translate(-c.x, -c.y, -c.z);
  return new Float32Array(s.getAttribute('position').array);
}

function retanguloArredondado(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

export function gerarModelo(id: Exclude<ModeloId, 'arquivo'>): Float32Array {
  const ext = (s: THREE.Shape, depth: number) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  if (id === 'chaveiro') {
    const s = retanguloArredondado(50, 22, 6);
    const furo = new THREE.Path();
    furo.absarc(-25 + 6.5, 0, 2.6, 0, Math.PI * 2, true);
    s.holes.push(furo);
    return paraMalha(ext(s, 3.2));
  }
  if (id === 'suporte') {
    // Perfil lateral (mm): base, batente à esquerda e haste inclinada a ~37° da mesa
    const pts = [[0, 0], [80, 0], [80, 6], [26, 6], [68, 38], [64, 43], [16, 6], [6, 6], [6, 16], [0, 16]];
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    return paraMalha(ext(s, 60));
  }
  // Engrenagem de 20 dentes
  const s = new THREE.Shape();
  const n = 20, rExt = 22, rRaiz = 18.8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, d = (Math.PI * 2) / n;
    const p = [
      [rRaiz, a], [rExt, a + d * 0.18], [rExt, a + d * 0.45], [rRaiz, a + d * 0.63],
    ];
    p.forEach(([r, t], k) => (i === 0 && k === 0 ? s.moveTo(r * Math.cos(t), r * Math.sin(t)) : s.lineTo(r * Math.cos(t), r * Math.sin(t))));
  }
  const furo = new THREE.Path();
  furo.absarc(0, 0, 4, 0, Math.PI * 2, true);
  s.holes.push(furo);
  return paraMalha(ext(s, 8));
}

export function malhaDeStl(geo: THREE.BufferGeometry): Float32Array {
  return paraMalha(geo);
}

/* ---------------- Primitivos (Adicionar Primitivo / Adicionar Peça) ---------------- */

export type Forma = 'cubo' | 'cilindro' | 'disco';
/** Tamanhos com que o ElegooSlicer cria os primitivos na Centauri Carbon (10% da mesa de 256 mm) */
export const TAMANHO_PRIMITIVO: Record<Forma, [number, number, number]> = {
  cubo: [25.6, 25.6, 25.6],
  cilindro: [25.6, 25.6, 25.6],
  disco: [25.6, 25.6, 0.2],
};

/** Furo (peça negativa) no plano da base, em mm a partir do centro do objeto */
export type Furo = { forma: 'cubo' | 'cilindro'; x: number; y: number; sx: number; sy: number };

const contorno = (forma: Forma | 'cubo', sx: number, sy: number, x = 0, y = 0, furo = false) => {
  const p = furo ? new THREE.Path() : new THREE.Shape();
  if (forma === 'cubo') {
    const pts = [[-sx / 2, -sy / 2], [sx / 2, -sy / 2], [sx / 2, sy / 2], [-sx / 2, sy / 2]];
    if (furo) pts.reverse();
    p.moveTo(x + pts[0][0], y + pts[0][1]);
    pts.slice(1).forEach(([a, b]) => p.lineTo(x + a, y + b));
    p.closePath();
  } else p.absellipse(x, y, sx / 2, sy / 2, 0, Math.PI * 2, furo, 0);
  return p;
};

const cabeDentro = (base: Forma, [bx, by]: number[], f: Furo, folga = 0.4) => {
  const rx = f.sx / 2 + folga, ry = f.sy / 2 + folga;
  if (base === 'cubo') return Math.abs(f.x) + rx <= bx / 2 && Math.abs(f.y) + ry <= by / 2;
  // dentro da elipse: testa os 4 extremos do furo
  return [[f.x + rx, f.y], [f.x - rx, f.y], [f.x, f.y + ry], [f.x, f.y - ry]].every(([x, y]) => (x / (bx / 2)) ** 2 + (y / (by / 2)) ** 2 <= 1);
};

/**
 * Objeto-base com os furos já recortados (o fatiador faz essa subtração ao fatiar).
 * Furos que encostam na borda ficam de fora no simulador e são devolvidos em `ignorados`.
 */
export function gerarBase(forma: Forma, tam: [number, number, number], furos: Furo[]) {
  const shape = contorno(forma, tam[0], tam[1]) as THREE.Shape;
  const ignorados: number[] = [];
  furos.forEach((f, i) => (cabeDentro(forma, tam, f) ? shape.holes.push(contorno(f.forma, f.sx, f.sy, f.x, f.y, true) as THREE.Path) : ignorados.push(i)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: tam[2], bevelEnabled: false, curveSegments: 48 });
  const s = g.index ? g.toNonIndexed() : g;
  return { malha: new Float32Array(s.getAttribute('position').array), ignorados };
}

/** Sólido simples (peça positiva ou desenho da peça negativa), base em z = z0 */
export function gerarSolido(forma: 'cubo' | 'cilindro', sx: number, sy: number, sz: number, x: number, y: number, z0: number) {
  const g = new THREE.ExtrudeGeometry(contorno(forma, sx, sy, x, y) as THREE.Shape, { depth: sz, bevelEnabled: false, curveSegments: 48 });
  g.translate(0, 0, z0);
  const s = g.index ? g.toNonIndexed() : g;
  return new Float32Array(s.getAttribute('position').array);
}

const fontes: Partial<Record<'normal' | 'negrito', ReturnType<FontLoader['parse']>>> = {};

/** Letras sem acento (a fonte 3D só tem o alfabeto básico) */
export const limparTexto = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^ -~]/g, '');

/**
 * Texto em relevo deitado no plano XY, base em z = 0, centrado em (0,0).
 * `altura` = tamanho da fonte em mm (como o campo Altura do Relevo); `relevo` = Profundidade.
 */
export function gerarTexto(texto: string, altura: number, relevo: number, negrito = true): Float32Array | null {
  const t = limparTexto(texto).trim();
  if (!t) return null;
  const k = negrito ? 'negrito' : 'normal';
  fontes[k] ??= new FontLoader().parse((negrito ? fonteNegrito : fonteNormal) as never);
  const g = new TextGeometry(t, { font: fontes[k]!, size: altura, depth: relevo, curveSegments: 4, bevelEnabled: false });
  const s = g.index ? g.toNonIndexed() : g;
  s.computeBoundingBox();
  const b = s.boundingBox!;
  s.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
  return new Float32Array(s.getAttribute('position').array);
}
