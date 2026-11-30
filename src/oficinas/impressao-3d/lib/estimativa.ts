/**
 * Estimativa didática de tempo e filamento (não substitui o fatiador real).
 * Ordem de grandeza da Centauri Carbon com o perfil 0.20mm Standard e Elegoo PLA
 * (vazão máx. do perfil: 21 mm³/s; aqui uma média menor por causa de acelerações e 1ª camada).
 */
export interface Parametros {
  alturaCamada: number; // mm
  paredes: number; // perímetros
  preenchimento: number; // 0..1
  suportes: boolean;
}

export interface Geometria {
  volume: number; // mm³
  area: number; // mm²
  altura: number; // mm
  volumeSobBalancos: number; // mm³ de ar sob faces em balanço
}

export const LARGURA_LINHA = 0.42; // mm, bico 0.4
export const DENSIDADE_PLA = 1.25; // g/cm³ (perfil Elegoo PLA @ECC)
const SECAO_FILAMENTO = Math.PI * 0.875 ** 2; // mm², filamento 1.75 mm
const VAZAO_BASE = 14; // mm³/s com camada de 0.20 mm
const SEG_POR_CAMADA = 2.5; // trocas de camada, viagens e retrações

export function estimar(g: Geometria, p: Parametros) {
  const camadas = Math.max(1, Math.ceil(g.altura / p.alturaCamada));
  // Casca = paredes laterais + tampas; numa peça fina ela é quase a peça inteira
  const casca = Math.min(g.volume, g.area * p.paredes * LARGURA_LINHA);
  const miolo = g.volume - casca;
  const suporte = p.suportes ? g.volumeSobBalancos * 0.15 : 0;
  const extrudado = casca + miolo * p.preenchimento + suporte;
  const vazao = VAZAO_BASE * (p.alturaCamada / 0.2);
  const segundos = extrudado / vazao + camadas * SEG_POR_CAMADA;
  return {
    camadas,
    extrudado,
    gramas: (extrudado / 1000) * DENSIDADE_PLA,
    metros: extrudado / SECAO_FILAMENTO / 1000,
    minutos: segundos / 60,
    suporte,
  };
}

export function formatarTempo(min: number) {
  if (min < 1) return '< 1 min';
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${Math.round(min)} min`;
}
