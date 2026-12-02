import React, { useState } from 'react';
import { ArrowDownToLine } from 'lucide-react';
import { MATERIAIS, planoRolo } from '../../lib/filamento';
import { fmt } from './interface';
import { Dica } from '../../../../components/ui';

/** Carretel visto de frente: o anel de filamento encolhe conforme o consumo */
const Carretel: React.FC<{ usado: number; cor: string }> = ({ usado, cor }) => {
  const resta = Math.max(0, 1 - usado);
  const rMin = 30, rMax = 88;
  const r = rMin + (rMax - rMin) * Math.sqrt(resta); // a área do anel é proporcional à massa
  return (
    <svg viewBox="0 0 220 244" className="w-full max-w-[260px]" role="img" aria-label={`Rolo com ${Math.round(resta * 100)}% do filamento restante`}>
      <circle cx="110" cy="110" r="104" fill="var(--wb-bench)" stroke="var(--wb-ink)" strokeWidth="3" />
      <circle cx="110" cy="110" r={rMax} fill="none" stroke="var(--wb-ink)" strokeOpacity="0.15" strokeDasharray="3 4" />
      <circle cx="110" cy="110" r={r} fill={cor} style={{ transition: 'r .6s cubic-bezier(.16,1,.3,1)' }} />
      {Array.from({ length: 8 }, (_, i) => (
        <circle key={i} cx="110" cy="110" r={rMin + ((r - rMin) * (i + 1)) / 9} fill="none" stroke="#000" strokeOpacity="0.08" />
      ))}
      <circle cx="110" cy="110" r={rMin} fill="var(--wb-paper)" stroke="var(--wb-ink)" strokeWidth="3" />
      <circle cx="110" cy="110" r="12" fill="var(--wb-ink)" />
      <text x="110" y="238" textAnchor="middle" fontSize="13" fontFamily="'JetBrains Mono Variable', monospace" fill="var(--wb-ink-2)">
        resta {Math.round(resta * 100)}%
      </text>
    </svg>
  );
};

export const CalculadoraRolo: React.FC<{ gramasSimulador: number | null }> = ({ gramasSimulador }) => {
  const [material, setMaterial] = useState<(typeof MATERIAIS)[number]['id']>('pla');
  const [diametro, setDiametro] = useState(1.75);
  const [pesoRolo, setPesoRolo] = useState(1000);
  const [gramas, setGramas] = useState(4);
  const [qtd, setQtd] = useState(20);
  const m = MATERIAIS.find((x) => x.id === material)!;
  const r = planoRolo({ pesoRolo, densidade: m.densidade, diametro, gramasPeca: gramas, quantidade: qtd });
  const num = (v: number, set: (n: number) => void, min: number, max: number, passo: number, rotulo: string, un: string) => (
    <label className="block">
      <span className="text-[14px] font-semibold">{rotulo}</span>
      <span className="mt-1.5 flex items-center gap-2">
        <input
          type="number"
          min={min}
          max={max}
          step={passo}
          value={v}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (!Number.isNaN(n)) set(Math.min(max, Math.max(min, n)));
          }}
          className="h-11 w-full rounded-xl border-[1.5px] border-wb-ink bg-white px-3 font-key text-[16px] outline-none focus:border-wb-orange"
        />
        <span className="w-8 text-[13px] text-wb-ink-3">{un}</span>
      </span>
    </label>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
      <div className="wb-panel space-y-4 p-5 sm:p-6">
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-[14px] font-semibold">Material</span>
            <select value={material} onChange={(e) => setMaterial(e.target.value as typeof material)} className="mt-1.5 h-11 w-full rounded-xl border-[1.5px] border-wb-ink bg-white px-3 text-[15px]">
              {MATERIAIS.map((x) => (
                <option key={x.id} value={x.id}>{x.nome} · {fmt(x.densidade)} g/cm³</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-[14px] font-semibold">Diâmetro</span>
            <select value={diametro} onChange={(e) => setDiametro(Number(e.target.value))} className="mt-1.5 h-11 w-full rounded-xl border-[1.5px] border-wb-ink bg-white px-3 text-[15px]">
              <option value={1.75}>1,75 mm</option>
              <option value={2.85}>2,85 mm</option>
            </select>
          </label>
        </div>
        <fieldset>
          <legend className="text-[14px] font-semibold">Peso do rolo</legend>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {[250, 500, 1000, 3000].map((p) => (
              <button key={p} type="button" aria-pressed={pesoRolo === p} onClick={() => setPesoRolo(p)} className={`h-10 rounded-xl border-[1.5px] border-wb-ink px-3 text-[14px] font-semibold ${pesoRolo === p ? 'bg-wb-ink text-wb-canvas' : 'bg-white'}`}>
                {p >= 1000 ? `${p / 1000} kg` : `${p} g`}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          {num(gramas, setGramas, 0.1, 5000, 0.1, 'Peso de 1 peça', 'g')}
          {num(qtd, setQtd, 1, 1000, 1, 'Quantidade de peças', 'un.')}
        </div>
        {gramasSimulador !== null && (
          <button type="button" onClick={() => setGramas(Math.round(gramasSimulador * 100) / 100)} className="wb-btn h-11 w-full bg-white px-4 text-[14.5px]">
            <ArrowDownToLine className="h-4 w-4" /> Usar a peça do simulador ({fmt(gramasSimulador)} g)
          </button>
        )}
        <Dica titulo="De onde vem o peso da peça">
          No ElegooSlicer, depois de Fatiar Mesa, a Pré-visualizar mostra em “Estimativa Total” o Filamento Total em metros e gramas. Use as gramas aqui.
        </Dica>
      </div>

      <div className="grid items-center gap-6 sm:grid-cols-[220px_1fr]">
        <div className="mx-auto w-full max-w-[240px]">
          <Carretel usado={Math.min(1, r.pctTotal / 100)} cor="#FF5A36" />
        </div>
        <dl className="grid gap-3" aria-live="polite">
          {[
            ['Um rolo de ' + (pesoRolo >= 1000 ? `${pesoRolo / 1000} kg` : `${pesoRolo} g`) + ' tem', `≈ ${fmt(r.metrosRolo, 0)} m de filamento`],
            ['1 peça gasta', `${fmt(gramas)} g · ${fmt(r.metrosPeca)} m · ${fmt(r.pctPeca)}% do rolo`],
            [`${qtd} peças gastam`, `${fmt(r.gTotal, 1)} g · ${fmt(r.mTotal, 1)} m · ${fmt(r.pctTotal, 1)}% do rolo`],
            ['Peças por rolo', `${r.pecasPorRolo.toLocaleString('pt-BR')} peças`],
            [r.rolos > 1 ? 'Rolos necessários' : 'Sobra no rolo', r.rolos > 1 ? `${Math.ceil(r.rolos)} rolos (${fmt(r.rolos, 2)})` : `${fmt(r.sobraG, 0)} g · ${fmt(r.sobraG / (r.metrosRolo ? pesoRolo / r.metrosRolo : 1), 0)} m`],
          ].map(([t, v]) => (
            <div key={t} className="wb-panel px-4 py-3">
              <dt className="text-[13px] text-wb-ink-3">{t}</dt>
              <dd className="font-key text-[17px] font-bold">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
};
