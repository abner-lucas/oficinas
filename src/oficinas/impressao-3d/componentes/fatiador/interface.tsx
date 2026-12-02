/**
 * Peças de interface no padrão visual do ElegooSlicer (medidas e cores tiradas do app instalado).
 */
import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

export const AZUL = '#1677FF';
export const fmt = (n: number, d = 2) => n.toFixed(d).replace('.', ',');

export const Cabeca: React.FC<{ icone: React.ReactNode; titulo: string; children?: React.ReactNode }> = ({ icone, titulo, children }) => (
  <div className="flex items-center gap-2 bg-[#f2f3f5] px-4 py-2.5 text-[15px] text-[#1f2329]">
    <span className="text-[#1677FF]">{icone}</span>
    {titulo}
    {children}
  </div>
);

export const Seletor: React.FC<{ valor: string; apagado?: boolean }> = ({ valor, apagado }) => (
  <div className={`flex h-8 min-w-0 flex-1 items-center gap-1.5 rounded border border-[#d0d4d9] px-2 ${apagado ? 'bg-[#f2f3f5] text-[#888]' : 'bg-white'}`}>
    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#888]" />
    <span className="truncate">{valor}</span>
  </div>
);

export const Grupo: React.FC<{ titulo: string; icone?: React.ReactNode }> = ({ titulo, icone }) => (
  <p className="!mt-3 flex items-center gap-1.5 border-b border-[#eceef0] pb-1 text-[14.5px] font-semibold first:!mt-0">
    {icone && <span className="text-[#1677FF]">{icone}</span>}
    {titulo}
  </p>
);

/** Linha "rótulo ........ [campo] unidade"; foco no campo mostra a explicação do ajuste */
export const Campo: React.FC<{ rotulo: string; un?: string; children: React.ReactNode; onFocus?: () => void; largo?: boolean }> = ({ rotulo, un, children, onFocus, largo }) => (
  <label className="flex items-center justify-between gap-3 py-1" onFocus={onFocus}>
    <span className="min-w-0 text-[#3a3f45]">{rotulo}</span>
    <span className={`flex shrink-0 items-center gap-1 ${largo ? 'w-[170px]' : 'w-[150px]'}`}>
      {children}
      {un && <span className="w-9 shrink-0 text-[12px] text-[#888]">{un}</span>}
    </span>
  </label>
);

/**
 * Número como no fatiador: aceita vírgula, confirma com Enter ou ao sair do campo,
 * e volta para o limite se o valor passar dele.
 */
export const Num: React.FC<{ v: number; min: number; max: number; casas?: number; on: (v: number) => void; desativado?: boolean; rotulo?: string }> = ({ v, min, max, casas = 2, on, desativado, rotulo }) => {
  const mostrar = (n: number) => (Number.isInteger(n) && casas === 0 ? String(n) : fmt(n, casas));
  const [txt, setTxt] = useState(mostrar(v));
  useEffect(() => setTxt(mostrar(v)), [v]);
  const confirmar = () => {
    const n = Number(txt.replace(',', '.'));
    if (Number.isNaN(n)) return setTxt(mostrar(v));
    const c = Math.min(max, Math.max(min, n));
    setTxt(mostrar(c));
    if (c !== v) on(c);
  };
  return (
    <input
      aria-label={rotulo}
      inputMode="decimal"
      value={txt}
      disabled={desativado}
      onChange={(e) => setTxt(e.target.value)}
      onBlur={confirmar}
      onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
      className="campo"
    />
  );
};

export const Explica: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="!mt-2 rounded bg-[#eef5ff] px-2.5 py-2 text-[12.5px] leading-snug text-[#2a4a6b]">{children}</div>
);

/** Botão da barra de ferramentas; desativado = existe no app, mas não no simulador */
export const Ferr: React.FC<{ id?: string; dica: string; ativo?: boolean; desativado?: boolean; onClick?: () => void; classe?: string; children: React.ReactNode }> = ({ id, dica, ativo, desativado, onClick, classe = '', children }) => (
  <button
    id={id}
    type="button"
    onClick={onClick}
    disabled={desativado}
    aria-label={desativado ? `${dica} (não disponível no simulador)` : dica}
    aria-pressed={ativo}
    title={desativado ? `${dica} — não disponível no simulador` : dica}
    className={`grid h-10 w-10 shrink-0 place-items-center rounded text-[#3a3f45] transition-colors disabled:text-[#c4c8cc] ${ativo ? 'bg-[#1677FF] text-white' : 'enabled:hover:bg-[#eef5ff]'} ${classe}`}
  >
    {children}
  </button>
);

export type ItemMenu =
  | { tipo: 'item'; rotulo: string; atalho?: string; icone?: React.ReactNode; acao?: () => void; desativado?: boolean; marcado?: boolean }
  | { tipo: 'sub'; rotulo: string; icone?: React.ReactNode; itens: ItemMenu[] }
  | { tipo: 'linha' };

/** Menu do botão direito com submenus, no estilo do ElegooSlicer */
export const Menu: React.FC<{ x: number; y: number; itens: ItemMenu[]; fechar: () => void; largura?: number }> = ({ x, y, itens, fechar, largura = 250 }) => {
  const [aberto, setAberto] = useState<number | null>(null);
  return (
    <div role="menu" className="absolute z-30 rounded-md bg-[#f9f9f9] py-1 text-[13.5px] text-[#1f2329] shadow-xl" style={{ left: x, top: y, width: largura }} onClick={(e) => e.stopPropagation()}>
      {itens.map((it, i) =>
        it.tipo === 'linha' ? (
          <div key={i} className="mx-2 my-1 border-t border-[#e3e5e8]" />
        ) : it.tipo === 'sub' ? (
          <div key={i} className="relative" onMouseEnter={() => setAberto(i)}>
            <button type="button" role="menuitem" aria-haspopup="true" aria-expanded={aberto === i} onClick={() => setAberto(aberto === i ? null : i)} className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#e8f0fe]">
              <span className="w-4 shrink-0">{it.icone}</span>
              <span className="flex-1">{it.rotulo}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            {aberto === i && (
              <div className="absolute left-full top-0 z-40 max-sm:left-6 max-sm:top-full">
                <Menu x={0} y={0} itens={it.itens} fechar={fechar} largura={180} />
              </div>
            )}
          </div>
        ) : (
          <button
            key={i}
            type="button"
            role="menuitem"
            disabled={it.desativado}
            title={it.desativado ? 'Existe no ElegooSlicer, mas não no simulador' : undefined}
            onMouseEnter={() => setAberto(null)}
            onClick={() => {
              it.acao?.();
              fechar();
            }}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left enabled:hover:bg-[#e8f0fe] disabled:text-[#b0b4b8]"
          >
            <span className="w-4 shrink-0">{it.marcado ? '✓' : it.icone}</span>
            <span className="flex-1">{it.rotulo}</span>
            {it.atalho && <span className="text-[12px] text-[#888]">{it.atalho}</span>}
          </button>
        )
      )}
    </div>
  );
};
