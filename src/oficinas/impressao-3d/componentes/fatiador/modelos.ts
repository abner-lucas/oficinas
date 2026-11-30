import * as THREE from 'three';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import fonteJson from 'three/examples/fonts/helvetiker_bold.typeface.json';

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

let fonte: ReturnType<FontLoader['parse']> | null = null;

/** Letras sem acento (a fonte 3D só tem o alfabeto básico) */
export const limparTexto = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7E]/g, '');

/** Texto em relevo deitado no plano XY, base em z = 0, centrado em (0,0) */
export function gerarTexto(texto: string, altura: number, relevo: number): Float32Array | null {
  const t = limparTexto(texto).trim();
  if (!t) return null;
  fonte ??= new FontLoader().parse(fonteJson as never);
  const g = new TextGeometry(t, { font: fonte, size: altura, depth: relevo, curveSegments: 4, bevelEnabled: false });
  const s = g.index ? g.toNonIndexed() : g;
  s.computeBoundingBox();
  const b = s.boundingBox!;
  s.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
  return new Float32Array(s.getAttribute('position').array);
}
