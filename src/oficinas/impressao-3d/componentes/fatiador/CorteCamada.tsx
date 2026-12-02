import React, { useEffect, useRef } from 'react';
import { LARGURA as LARGURA_LINHA } from '../../lib/fatiamento';

export type Padrao = 'zigue' | 'grade' | 'linha' | 'cubico' | 'giroide';

/** Cores do "Tipo de Linha" na Pré-visualização do ElegooSlicer/OrcaSlicer */
export const CORES_LINHA = {
  externo: '#FF7D38',
  interno: '#FFE64D',
  preenchimento: '#B03029',
  topo: '#F04040',
  base: '#665CC7',
  solido: '#9654CC',
  suporte: '#5ED194',
  saia: '#00876E',
};

type Props = {
  contornos: number[][];
  caixa: { min: number[]; max: number[] };
  paredes: number;
  preenchimento: number; // 0..1
  padrao: Padrao;
  camada: number; // índice 1..total
  total: number;
  solida: 'topo' | 'base' | 'solido' | null; // camadas sólidas (100%)
};

/**
 * Desenha a camada vista de cima como no fatiador: paredes (perímetros) em laranja e amarelo,
 * preenchimento interno no padrão escolhido e recortado pelo contorno da peça.
 */
export const CorteCamada: React.FC<Props> = ({ contornos, caixa, paredes, preenchimento, padrao, camada, total, solida }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * dpr;
    cv.height = H * dpr;
    const g = cv.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#2b2f33';
    g.fillRect(0, 0, W, H);

    const bw = caixa.max[0] - caixa.min[0], bh = caixa.max[1] - caixa.min[1];
    const esc = Math.min((W - 40) / Math.max(bw, 1), (H - 40) / Math.max(bh, 1));
    // grade de 1 cm
    g.strokeStyle = 'rgba(255,255,255,0.06)';
    g.lineWidth = 1;
    const passo = 10 * esc;
    if (passo > 6) {
      for (let x = (W / 2) % passo; x < W; x += passo) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let y = (H / 2) % passo; y < H; y += passo) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    }
    if (!contornos.length) {
      g.fillStyle = '#9aa39e';
      g.font = '14px sans-serif';
      g.fillText('Nada nesta altura.', 20, 30);
      return;
    }
    const cx = (caixa.min[0] + caixa.max[0]) / 2, cy = (caixa.min[1] + caixa.max[1]) / 2;
    const px = (x: number) => W / 2 + (x - cx) * esc;
    const py = (y: number) => H / 2 - (y - cy) * esc;

    const caminho = new Path2D();
    for (const l of contornos) {
      caminho.moveTo(px(l[0]), py(l[1]));
      for (let i = 2; i < l.length; i += 2) caminho.lineTo(px(l[i]), py(l[i + 1]));
      caminho.closePath();
    }
    g.save();
    g.clip(caminho, 'evenodd');
    g.fillStyle = '#3a3f44';
    g.fillRect(0, 0, W, H);

    // Preenchimento: espaçamento real = largura da linha ÷ densidade
    const dens = solida ? 1 : preenchimento;
    if (dens > 0) {
      const lw = Math.max(1, LARGURA_LINHA * esc * 0.9);
      g.strokeStyle = solida ? CORES_LINHA[solida] : CORES_LINHA.preenchimento;
      g.lineWidth = lw;
      const diag = Math.hypot(W, H);
      const esp = Math.max(lw * 1.05, ((solida ? 1 : padrao === 'grade' ? 2 : 1) * LARGURA_LINHA * esc) / dens);
      if (padrao === 'giroide' && !solida) {
        // ondas que trocam de direção e de fase a cada camada, como o giroide
        const vert = camada % 2 === 0;
        const amp = esp * 0.32, k = (Math.PI * 2) / (esp * 2), fase = camada * 0.35;
        for (let o = -esp; o < (vert ? W : H) + esp; o += esp) {
          g.beginPath();
          for (let t = 0; t <= (vert ? H : W); t += 3) {
            const d = o + amp * Math.sin(t * k + fase);
            if (vert) { if (t === 0) g.moveTo(d, t); else g.lineTo(d, t); }
            else { if (t === 0) g.moveTo(t, d); else g.lineTo(t, d); }
          }
          g.stroke();
        }
      } else {
        const angs = solida
          ? [camada % 2 ? Math.PI / 4 : -Math.PI / 4]
          : padrao === 'grade'
            ? [Math.PI / 4, -Math.PI / 4]
            : padrao === 'linha'
              ? [Math.PI / 4]
              : padrao === 'cubico'
                ? [((camada % 3) * Math.PI) / 3]
                : [camada % 2 ? Math.PI / 4 : -Math.PI / 4];
        for (const a of angs) {
          g.save();
          g.translate(W / 2, H / 2);
          g.rotate(a);
          for (let o = -diag; o < diag; o += esp) { g.beginPath(); g.moveTo(o, -diag); g.lineTo(o, diag); g.stroke(); }
          g.restore();
        }
      }
    }

    // Paredes: cada traço de largura 2·n·linha recortado por dentro vira uma faixa de n linhas
    for (let n = paredes; n >= 1; n--) {
      g.strokeStyle = n === 1 ? CORES_LINHA.externo : CORES_LINHA.interno;
      g.lineWidth = 2 * n * LARGURA_LINHA * esc;
      g.lineJoin = 'round';
      g.stroke(caminho);
    }
    g.restore();

    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.font = "12px 'JetBrains Mono Variable', monospace";
    g.fillText(`Camada ${camada}/${total}${solida === 'topo' ? ' · superfície superior' : solida === 'base' ? ' · superfície inferior' : solida === 'solido' ? ' · preenchimento sólido' : ''}`, 12, H - 12);
  }, [contornos, caixa, paredes, preenchimento, padrao, camada, total, solida]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={`Vista de cima da camada ${camada} de ${total}, com as cores do Tipo de Linha do fatiador`}
      className="h-full w-full rounded-xl"
    />
  );
};
