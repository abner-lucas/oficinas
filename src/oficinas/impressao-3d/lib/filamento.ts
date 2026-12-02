/** Calculadora do rolo: quanto de um carretel comercial uma peça (ou uma turma) consome */
export const MATERIAIS = [
  { id: 'pla', nome: 'PLA', densidade: 1.24 },
  { id: 'petg', nome: 'PETG', densidade: 1.27 },
  { id: 'abs', nome: 'ABS', densidade: 1.04 },
  { id: 'asa', nome: 'ASA', densidade: 1.07 },
  { id: 'tpu', nome: 'TPU', densidade: 1.21 },
] as const;

/** Gramas em 1 metro de filamento: densidade (g/cm³) × área da seção (mm²) */
export const gramasPorMetro = (densidade: number, diametro: number) => densidade * Math.PI * (diametro / 2) ** 2;

export function planoRolo(p: { pesoRolo: number; densidade: number; diametro: number; gramasPeca: number; quantidade: number }) {
  const gpm = gramasPorMetro(p.densidade, p.diametro);
  const gTotal = p.gramasPeca * p.quantidade;
  return {
    metrosRolo: p.pesoRolo / gpm,
    metrosPeca: p.gramasPeca / gpm,
    gTotal,
    mTotal: gTotal / gpm,
    pctPeca: (p.gramasPeca / p.pesoRolo) * 100,
    pctTotal: (gTotal / p.pesoRolo) * 100,
    pecasPorRolo: p.gramasPeca > 0 ? Math.floor(p.pesoRolo / p.gramasPeca) : 0,
    rolos: gTotal / p.pesoRolo,
    sobraG: p.pesoRolo - (gTotal % p.pesoRolo || (gTotal ? p.pesoRolo : 0)),
  };
}
