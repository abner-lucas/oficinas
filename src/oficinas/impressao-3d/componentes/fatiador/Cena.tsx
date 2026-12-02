import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export const MESA = 256; // mm, área útil da Centauri Carbon

type Props = {
  malha: Float32Array;
  balanco: Float32Array | null; // triângulos em balanço (vermelho)
  suporte: Float32Array | null; // prismas de suporte (verde)
  zCorte: number | null; // prévia por camadas
  contornos: number[][];
  cor: string;
  foraDaMesa: boolean;
  /** peças negativas (furos) desenhadas translúcidas, como no ElegooSlicer */
  negativas?: Float32Array | null;
  /** Pré-visualizar: contornos de todas as camadas até a atual, coloridos [x0,y0,x1,y1,..] por camada */
  caminhos?: { z: number; contornos: number[][]; cor: string }[] | null;
  /** clique sem arrastar: diz se acertou a peça e onde (px dentro da cena) */
  aoClicar?: (e: { acertou: boolean; x: number; y: number; botao: 'esq' | 'dir' }) => void;
  /** Pré-visualizar mostra só os caminhos (a peça vira um vulto) */
  soCaminhos?: boolean;
};

function texturaMesa() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d')!;
  g.fillStyle = '#444646';
  g.fillRect(0, 0, 1024, 1024);
  // textura granulada do PEI
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    g.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
  }
  const passo = 1024 / (MESA / 10);
  for (let i = 0; i <= MESA / 10; i++) {
    g.strokeStyle = i % 5 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.08)';
    g.lineWidth = i % 5 === 0 ? 2 : 1;
    g.beginPath(); g.moveTo(i * passo, 0); g.lineTo(i * passo, 1024); g.stroke();
    g.beginPath(); g.moveTo(0, i * passo); g.lineTo(1024, i * passo); g.stroke();
  }
  g.fillStyle = 'rgba(255,255,255,0.28)';
  g.font = '600 26px sans-serif';
  g.fillText('CENTAURI CARBON · 256 × 256 mm', 24, 1000);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function geometria(pos: Float32Array | null) {
  const g = new THREE.BufferGeometry();
  if (pos && pos.length) {
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.computeVertexNormals();
  }
  return g;
}

export const Cena: React.FC<Props> = ({ malha, balanco, suporte, zCorte, contornos, cor, foraDaMesa, negativas, caminhos, aoClicar, soCaminhos }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const cliqueRef = useRef(aoClicar);
  cliqueRef.current = aoClicar;
  const s = useRef<{
    render: () => void;
    peca: THREE.Mesh;
    fantasma: THREE.Mesh;
    bal: THREE.Mesh;
    sup: THREE.Mesh;
    linhas: THREE.LineSegments;
    plano: THREE.Plane;
    moldura: THREE.LineSegments;
    neg: THREE.Mesh;
    trilhas: THREE.LineSegments;
  } | null>(null);

  useEffect(() => {
    const host = hostRef.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.localClippingEnabled = true;
    host.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');

    const cena = new THREE.Scene();
    cena.background = new THREE.Color('#e7e7e7'); // cor medida na tela do ElegooSlicer
    const cam = new THREE.PerspectiveCamera(38, 1, 1, 3000);
    cam.up.set(0, 0, 1);
    cam.position.set(90, -260, 190);
    const ctr = new OrbitControls(cam, renderer.domElement);
    ctr.target.set(0, 0, 10);
    ctr.enableDamping = true;
    ctr.maxPolarAngle = Math.PI * 0.49;
    ctr.minDistance = 60;
    ctr.maxDistance = 900;

    cena.add(new THREE.HemisphereLight(0xffffff, 0x404846, 1.6));
    const sol = new THREE.DirectionalLight(0xffffff, 1.8);
    sol.position.set(120, -180, 300);
    cena.add(sol);

    const mesa = new THREE.Mesh(new THREE.PlaneGeometry(MESA, MESA), new THREE.MeshStandardMaterial({ map: texturaMesa(), roughness: 0.9 }));
    mesa.position.z = -0.05;
    cena.add(mesa);
    const borda = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(MESA, MESA, MESA)),
      new THREE.LineBasicMaterial({ color: 0x9aa1a9, transparent: true, opacity: 0.6 })
    );
    borda.position.z = MESA / 2;
    cena.add(borda);
    const moldura = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(MESA, MESA)),
      new THREE.LineBasicMaterial({ color: 0x5a5d5f })
    );
    cena.add(moldura);

    const plano = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e6);
    const peca = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.02, flatShading: true, clippingPlanes: [plano], side: THREE.DoubleSide }));
    const fantasma = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, depthWrite: false }));
    const bal = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xdc2626, polygonOffset: true, polygonOffsetFactor: -1, clippingPlanes: [plano], side: THREE.DoubleSide }));
    const sup = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x1e8e3e, transparent: true, opacity: 0.55, clippingPlanes: [plano], side: THREE.DoubleSide, depthWrite: false }));
    const linhas = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x1f2329 }));
    const neg = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x8a8f94, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }));
    const trilhas = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ vertexColors: true }));
    cena.add(peca, fantasma, bal, sup, linhas, neg, trilhas);

    // Clique (sem arrastar a câmera) seleciona a peça; botão direito abre o menu
    const ray = new THREE.Raycaster();
    let inicio: { x: number; y: number } | null = null;
    const el = renderer.domElement;
    const desce = (e: PointerEvent) => (inicio = { x: e.clientX, y: e.clientY });
    const sobe = (e: PointerEvent) => {
      if (!inicio || Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > 4) return;
      const r = el.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
      const acertou = !!peca.geometry.getAttribute('position') && ray.intersectObject(peca).length > 0;
      cliqueRef.current?.({ acertou, x: e.clientX - r.left, y: e.clientY - r.top, botao: e.button === 2 ? 'dir' : 'esq' });
    };
    el.addEventListener('pointerdown', desce);
    el.addEventListener('pointerup', sobe);
    el.addEventListener('contextmenu', (e) => e.preventDefault());

    let raf = 0, visivel = true;
    const render = () => renderer.render(cena, cam);
    const laco = () => {
      ctr.update();
      render();
      raf = requestAnimationFrame(laco);
    };
    const ro = new ResizeObserver(() => {
      const w = host.clientWidth, h = host.clientHeight;
      renderer.setSize(w, h);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      render();
    });
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visivel) raf = requestAnimationFrame(laco);
    });
    io.observe(host);
    s.current = { render, peca, fantasma, bal, sup, linhas, plano, moldura, neg, trilhas };

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener('pointerdown', desce);
      el.removeEventListener('pointerup', sobe);
      ctr.dispose();
      renderer.dispose();
      host.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    const c = s.current;
    if (!c) return;
    c.peca.geometry.dispose();
    c.peca.geometry = geometria(malha);
    c.fantasma.geometry = c.peca.geometry;
  }, [malha]);

  useEffect(() => {
    const c = s.current;
    if (!c) return;
    c.bal.geometry.dispose();
    c.bal.geometry = geometria(balanco);
    c.sup.geometry.dispose();
    c.sup.geometry = geometria(suporte);
  }, [balanco, suporte]);

  useEffect(() => {
    const c = s.current;
    if (!c) return;
    (c.peca.material as THREE.MeshStandardMaterial).color.set(cor);
    (c.moldura.material as THREE.LineBasicMaterial).color.set(foraDaMesa ? 0xdc2626 : 0x5a5d5f);
  }, [cor, foraDaMesa]);

  useEffect(() => {
    const c = s.current;
    if (!c) return;
    c.plano.constant = zCorte ?? 1e6;
    c.fantasma.visible = zCorte !== null;
    c.peca.visible = !soCaminhos;
    c.bal.visible = !soCaminhos;
    const pts: number[] = [];
    if (zCorte !== null) {
      for (const l of contornos) for (let i = 2; i < l.length; i += 2) pts.push(l[i - 2], l[i - 1], zCorte, l[i], l[i + 1], zCorte);
    }
    c.linhas.geometry.dispose();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    c.linhas.geometry = g;
  }, [zCorte, contornos, soCaminhos]);

  useEffect(() => {
    const c = s.current;
    if (!c) return;
    c.neg.geometry.dispose();
    c.neg.geometry = geometria(negativas ?? null);
    c.neg.visible = zCorte === null;
  }, [negativas, zCorte]);

  // Caminhos da Pré-visualizar: cada camada com a cor do seu tipo de linha
  useEffect(() => {
    const c = s.current;
    if (!c) return;
    const pos: number[] = [], cores: number[] = [];
    const col = new THREE.Color();
    for (const cam of caminhos ?? []) {
      col.set(cam.cor);
      for (const l of cam.contornos)
        for (let i = 2; i < l.length; i += 2) {
          pos.push(l[i - 2], l[i - 1], cam.z, l[i], l[i + 1], cam.z);
          cores.push(col.r, col.g, col.b, col.r, col.g, col.b);
        }
    }
    c.trilhas.geometry.dispose();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
    c.trilhas.geometry = g;
  }, [caminhos]);

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label="Vista 3D da mesa da impressora com a peça. Arraste para girar a câmera, role para aproximar."
      className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
    />
  );
};
