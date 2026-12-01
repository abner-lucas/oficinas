/**
 * Lista única de siglas do portal: alimenta a marcação clicável no texto e o glossário.
 * Para incluir uma sigla nova, basta acrescentar aqui.
 * `marcar: false` = aparece no glossário, mas não é sublinhada no texto (frequente demais).
 */
export type Sigla = { sigla: string; extenso: string; explica: string; marcar?: boolean };

export const SIGLAS: Sigla[] = [
  { sigla: '3D', extenso: 'Três dimensões', explica: 'Objeto com largura, profundidade e altura.', marcar: false },
  { sigla: '3MF', extenso: '3D Manufacturing Format', explica: 'Arquivo 3D que guarda a forma, as cores e as configurações de impressão juntas.' },
  { sigla: 'A4', extenso: 'Formato de papel A4 (norma ISO 216)', explica: 'Folha de 210 × 297 mm, a de impressora comum.' },
  { sigla: 'AMF', extenso: 'Additive Manufacturing File Format', explica: 'Formato de arquivo para manufatura aditiva, pouco usado hoje.' },
  { sigla: 'CAD', extenso: 'Computer-Aided Design (desenho assistido por computador)', explica: 'Programas para desenhar peças com medidas exatas, como Tinkercad, Onshape e FreeCAD.' },
  { sigla: 'CC', extenso: 'Centauri Carbon', explica: 'Abreviação da impressora Elegoo Centauri Carbon nos perfis do fatiador (ex.: “@Elegoo CC 0.4 nozzle”).' },
  { sigla: 'G-code', extenso: 'Código G (linguagem de comandos de máquina)', explica: 'Lista de comandos de movimento, temperatura e extrusão que a impressora executa linha a linha.' },
  { sigla: 'IFPA', extenso: 'Instituto Federal de Educação, Ciência e Tecnologia do Pará', explica: 'Instituição onde as oficinas acontecem, no Campus Breves.' },
  { sigla: 'OBJ', extenso: 'Wavefront Object', explica: 'Formato de malha 3D com cor e textura, comum em arte digital e escaneamento.' },
  { sigla: 'PA', extenso: 'Pará', explica: 'Estado brasileiro onde fica Breves, no arquipélago do Marajó.' },
  { sigla: 'PEI', extenso: 'Polieterimida', explica: 'Plástico resistente ao calor que cobre a chapa da mesa: segura a peça quente e solta quando esfria.' },
  { sigla: 'PLA', extenso: 'Poliácido láctico (ácido polilático)', explica: 'Plástico feito de amido de milho ou cana, fácil de imprimir. É o filamento usado na oficina.' },
  { sigla: 'PTFE', extenso: 'Politetrafluoretileno (teflon)', explica: 'Material do tubo liso que leva o filamento do carretel até o cabeçote.' },
  { sigla: 'STEP', extenso: 'Standard for the Exchange of Product model data', explica: 'Arquivo de CAD com geometria exata e medidas editáveis.' },
  { sigla: 'STL', extenso: 'Stereolithography (estereolitografia)', explica: 'O formato 3D mais comum para baixar: guarda só a forma, como uma malha de triângulos.' },
  { sigla: 'SVG', extenso: 'Scalable Vector Graphics', explica: 'Desenho vetorial 2D. O fatiador consegue transformar um SVG em peça com relevo.' },
];

const MAPA = new Map(SIGLAS.map((s) => [s.sigla, s]));
export const buscarSigla = (s: string) => MAPA.get(s);

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Palavra inteira, com acentos: não pode haver letra/número colado antes ou depois.
// Um ponto antes é permitido (".STL"); hífen depois não ("PLA-CF" não é PLA).
const RE = new RegExp(
  `(?<![\\p{L}\\p{N}-])(${SIGLAS.filter((s) => s.marcar !== false)
    .map((s) => s.sigla)
    .sort((a, b) => b.length - a.length)
    .map(escapar)
    .join('|')})(?![\\p{L}\\p{N}-])`,
  'gu'
);

/** Divide o texto em trechos comuns e siglas */
export function partesComSiglas(texto: string): (string | { sigla: string })[] {
  const out: (string | { sigla: string })[] = [];
  let ultimo = 0;
  for (const m of texto.matchAll(RE)) {
    if (m.index! > ultimo) out.push(texto.slice(ultimo, m.index));
    out.push({ sigla: m[1] });
    ultimo = m.index! + m[0].length;
  }
  if (ultimo < texto.length) out.push(texto.slice(ultimo));
  return out;
}
