/**
 * Conteúdo editável da oficina. Troque textos, links e fotos aqui sem mexer nos componentes.
 */
const BASE = import.meta.env.BASE_URL;
export const foto = (nome: string) => `${BASE}images/real/${nome}.jpg`;

export const CONTATO = {
  email: 'makermarajo@ifpa.edu.br',
  site: 'https://makermarajo.com',
  lab: 'Laboratório IFPA MAKER Marajó',
  campus: 'IFPA Campus Breves',
};

export const ROTAS = [
  { to: '/oficinas/impressao-3d', rotulo: 'Apresentação', curto: 'Oficina' },
  { to: '/oficinas/impressao-3d/fatiador', rotulo: 'Simulador de fatiador', curto: 'Fatiador' },
  { to: '/oficinas/impressao-3d/modelagem', rotulo: 'Modelagem 3D', curto: 'Modelagem' },
  { to: '/oficinas/impressao-3d/modelos', rotulo: 'Onde achar modelos', curto: 'Modelos' },
  { to: '/oficinas/impressao-3d/apoio', rotulo: 'Material de apoio', curto: 'Apoio' },
] as const;

export const PUBLICO = [
  { titulo: 'Estudantes do IFPA', texto: 'De qualquer curso e série. Serve como primeiro contato antes de usar o laboratório em projetos.' },
  { titulo: 'Servidores', texto: 'Docentes e técnicos que querem levar a impressão 3D para aulas, pesquisa ou manutenção.' },
  { titulo: 'Comunidade de Breves', texto: 'Estudantes de escolas públicas, artesãos e curiosos. Não precisa saber nada de 3D.' },
];

export const APRENDIZADOS = [
  'Onde baixar modelos 3D prontos e gratuitos, e como escolher um bom',
  'Conferir o tamanho real da peça em milímetros com o paquímetro',
  'Abrir o modelo no fatiador, deitar, escalar e posicionar na mesa',
  'Gravar o seu nome em relevo sem abrir nenhum programa de modelagem',
  'Os ajustes que mais mudam a peça: camada, paredes, preenchimento e suportes',
  'Acompanhar a primeira camada e tirar a peça da mesa sem quebrar',
];

export type Etapa = {
  n: string;
  titulo: string;
  resumo: string;
  itens: string[];
  cor: string;
  link?: { to: string; texto: string };
};

export const ETAPAS: Etapa[] = [
  {
    n: '01',
    titulo: 'Vitrine e como a impressora funciona',
    resumo: 'Pegar na mão peças feitas no laboratório e entender o caminho do filamento até a mesa.',
    itens: [
      'Peças reais da vitrine: canoas marajoaras, vasos, chassis de robôs',
      'Carretel de PLA 1,75 mm → extrusora → bico quente (~210 °C) → mesa aquecida (~60 °C)',
      'A peça nasce em camadas finas, de baixo para cima',
    ],
    cor: 'var(--wb-orange)',
  },
  {
    n: '02',
    titulo: 'Busca de modelos e medidas',
    resumo: 'Achar um arquivo .STL ou .3MF pronto e checar se ele serve antes de baixar.',
    itens: [
      'MakerWorld, Printables, Thingiverse e Thangs',
      'Base plana? Fotos de quem já imprimiu? Tamanho em mm?',
      'Medir objetos reais com o paquímetro digital para ter noção de escala',
    ],
    cor: 'var(--wb-blue)',
    link: { to: '/oficinas/impressao-3d/modelos', texto: 'Guia de repositórios' },
  },
  {
    n: '03',
    titulo: 'Fatiamento e personalização',
    resumo: 'Preparar a peça no fatiador e gravar o próprio nome nela, direto no programa.',
    itens: [
      'Importar, deitar na face plana, escalar e posicionar',
      'Adicionar texto em relevo sobre a peça',
      'Altura de camada, paredes, preenchimento e suportes',
    ],
    cor: 'var(--wb-green)',
    link: { to: '/oficinas/impressao-3d/fatiador', texto: 'Treinar no simulador' },
  },
  {
    n: '04',
    titulo: 'Impressão e canetas 3D',
    resumo: 'As máquinas imprimem os chaveiros da turma enquanto todo mundo desenha no ar com as canetas 3D.',
    itens: [
      'Acompanhar a primeira camada: é ela que decide se a peça dá certo',
      'Canetas 3D: sentir o PLA derreter e endurecer na mão',
      'Tirar a peça da chapa flexível e levar o chaveiro para casa',
    ],
    cor: 'var(--wb-purple)',
  },
];

export type Repositorio = {
  nome: string;
  url: string;
  busca: (q: string) => string;
  cor: string;
  forte: string;
  dicas: string[];
};

export const REPOSITORIOS: Repositorio[] = [
  {
    nome: 'MakerWorld',
    url: 'https://makerworld.com',
    busca: (q) => `https://makerworld.com/en/search/models?keyword=${encodeURIComponent(q)}`,
    cor: '#1E8E3E',
    forte: 'Muitos modelos já com perfil de impressão pronto (arquivo .3MF).',
    dicas: [
      'Abra a aba de perfis de impressão: muitos já vêm com camada e suportes ajustados.',
      'O número de impressões e a nota mostram se o modelo funciona na prática.',
    ],
  },
  {
    nome: 'Printables',
    url: 'https://www.printables.com',
    busca: (q) => `https://www.printables.com/search/models?q=${encodeURIComponent(q)}`,
    cor: '#FF6B35',
    forte: 'Comunidade ativa e a seção "Makes" com fotos de quem imprimiu.',
    dicas: [
      'Ordene por "Popular" ou "Mais baixados" para começar pelo que já foi testado.',
      'Leia a descrição: o autor costuma dizer se precisa de suporte.',
    ],
  },
  {
    nome: 'Thingiverse',
    url: 'https://www.thingiverse.com',
    busca: (q) => `https://www.thingiverse.com/search?q=${encodeURIComponent(q)}`,
    cor: '#0088CC',
    forte: 'O acervo mais antigo, com uma quantidade enorme de peças.',
    dicas: [
      'Veja a aba "Makes" antes de baixar: modelos antigos às vezes têm erros.',
      'Muitos modelos são "customizáveis" e aceitam medidas diferentes.',
    ],
  },
  {
    nome: 'Thangs',
    url: 'https://thangs.com',
    busca: (q) => `https://thangs.com/search/${encodeURIComponent(q)}?scope=all`,
    cor: '#6D358A',
    forte: 'Busca em vários sites ao mesmo tempo e busca por forma parecida.',
    dicas: [
      'Útil quando você não acha nada nos outros: ele procura em vários acervos.',
      'Confira em qual site o arquivo está hospedado e a licença de uso.',
    ],
  },
];

export const TERMOS = [
  { pt: 'Chaveiro / tag', en: 'keychain tag' },
  { pt: 'Peça articulada que já sai montada', en: 'print in place articulated' },
  { pt: 'Suporte de celular dobrável', en: 'foldable phone stand' },
  { pt: 'Organizador / presilha de cabos', en: 'cable clip organizer' },
  { pt: 'Vaso em espiral (parede única)', en: 'spiral vase mode' },
  { pt: 'Vaso / cesto vazado', en: 'voronoi vase' },
  { pt: 'Caixa para Arduino', en: 'arduino uno case' },
  { pt: 'Chassi de robô', en: 'robot chassis' },
  { pt: 'Teste de calibração', en: 'calibration test' },
  { pt: 'Engrenagem', en: 'gear' },
  { pt: 'Sem suporte', en: 'no supports' },
  { pt: 'Porta-lápis', en: 'pen holder' },
];

export const CHECKLIST = [
  { id: 'base', texto: 'Tem uma face plana grande para encostar na mesa', porque: 'Menos suporte, menos filamento e mais chance de dar certo.' },
  { id: 'makes', texto: 'Tem fotos de pessoas que já imprimiram (Makes)', porque: 'Prova que o arquivo funciona fora do computador do autor.' },
  { id: 'tamanho', texto: 'O tamanho em mm cabe na mesa e faz sentido', porque: 'Compare com o paquímetro ou uma régua antes de imprimir.' },
  { id: 'tempo', texto: 'O tempo estimado é curto (menos de 1 hora para começar)', porque: 'Peças longas têm mais chance de falha e ocupam a máquina.' },
  { id: 'detalhes', texto: 'Não tem partes muito finas (menos de 1 mm)', porque: 'Paredes finas quebram ou nem chegam a ser impressas.' },
  { id: 'licenca', texto: 'A licença permite o uso que você quer', porque: 'Muitos modelos não podem ser vendidos, só usados.' },
];

export const FORMATOS = [
  { ext: '.STL', o: 'Só a forma (malha de triângulos). O formato mais comum para baixar.', quando: 'Baixar e imprimir peças prontas.', cor: 'var(--wb-orange)' },
  { ext: '.3MF', o: 'Forma + cores + configurações de impressão num arquivo só.', quando: 'Quando o autor já deixou o perfil ajustado.', cor: 'var(--wb-green)' },
  { ext: '.OBJ', o: 'Malha com cor e textura. Comum em arte digital e escaneamento.', quando: 'Modelos vindos do Blender ou de scanner 3D.', cor: 'var(--wb-blue)' },
  { ext: '.STEP', o: 'Geometria exata de CAD, com medidas editáveis.', quando: 'Adaptar furos, encaixes e medidas de peças técnicas.', cor: 'var(--wb-purple)' },
  { ext: '.gcode', o: 'Instruções de movimento da máquina, geradas pelo fatiador.', quando: 'É o que vai para a impressora. Vale só para aquela máquina.', cor: 'var(--wb-red)' },
];

export const FERRAMENTAS = [
  { nome: 'Tinkercad', url: 'https://www.tinkercad.com', nivel: 'Primeiro contato', texto: 'No navegador, montando blocos. Ótimo para chaveiros, placas e caixas simples.' },
  { nome: 'Onshape (plano gratuito/educacional)', url: 'https://www.onshape.com', nivel: 'Peças técnicas', texto: 'CAD paramétrico no navegador, com esboço e medidas. Roda até em computador simples.' },
  { nome: 'FreeCAD', url: 'https://www.freecad.org', nivel: 'Peças técnicas', texto: 'CAD paramétrico livre e gratuito, instalado no computador.' },
  { nome: 'Fusion (licença pessoal/educacional)', url: 'https://www.autodesk.com/products/fusion-360/personal', nivel: 'Peças técnicas', texto: 'Muito usado em engenharia; gratuito para uso pessoal e educacional.' },
  { nome: 'Blender', url: 'https://www.blender.org', nivel: 'Formas orgânicas', texto: 'Livre, para personagens, esculturas e formas curvas. Medidas exigem mais cuidado.' },
];

export const FATIADORES = [
  { nome: 'OrcaSlicer', url: 'https://github.com/SoftFever/OrcaSlicer/releases', texto: 'Livre, com perfis para muitas impressoras.' },
  { nome: 'ElegooSlicer', url: 'https://github.com/ELEGOO-3D/ElegooSlicer/releases', texto: 'Versão da Elegoo, com o perfil da Centauri Carbon já pronto.' },
];

export const GLOSSARIO = [
  { t: 'Balanço (overhang)', d: 'Parte da peça que fica "no ar", sem nada embaixo. Acima de ~45° da vertical costuma precisar de suporte.' },
  { t: 'Bico (nozzle)', d: 'Ponta de metal aquecida por onde o plástico derretido sai. O mais comum tem 0,4 mm.' },
  { t: 'Borda (brim)', d: 'Abas finas em volta da primeira camada para a peça grudar melhor na mesa.' },
  { t: 'Camada (layer)', d: 'Cada "fatia" horizontal da peça. A altura de camada define o acabamento e o tempo.' },
  { t: 'CoreXY', d: 'Tipo de movimentação em que dois motores trabalham juntos para mover o cabeçote em X e Y. Permite alta velocidade.' },
  { t: 'Extrusora', d: 'Mecanismo com engrenagens que empurra o filamento para dentro do bico.' },
  { t: 'Fatiador (slicer)', d: 'Programa que corta o modelo em camadas e gera o G-code para a impressora.' },
  { t: 'Filamento', d: 'O "fio" de plástico enrolado no carretel. O mais usado tem 1,75 mm de diâmetro.' },
  { t: 'G-code', d: 'Lista de comandos (mover, aquecer, extrudar) que a impressora executa linha a linha.' },
  { t: 'Giroide (gyroid)', d: 'Padrão de preenchimento em ondas, resistente em todas as direções.' },
  { t: 'Mesa (bed)', d: 'Superfície aquecida onde a peça é construída. Na Centauri Carbon é uma chapa flexível magnética PEI.' },
  { t: 'Paquímetro', d: 'Instrumento de medida com precisão de centésimos de milímetro. Mede dimensões externas, internas e profundidade.' },
  { t: 'Parede / perímetro', d: 'Contorno externo de cada camada. Mais paredes = peça mais forte.' },
  { t: 'PEI', d: 'Material da superfície da mesa. Segura bem o PLA quente e solta a peça quando esfria e a chapa é flexionada.' },
  { t: 'PLA', d: 'Plástico feito de amido de milho, fácil de imprimir e o mais usado em escolas.' },
  { t: 'Preenchimento (infill)', d: 'Estrutura interna da peça. 15% já é suficiente para a maioria dos objetos decorativos.' },
  { t: 'Primeira camada', d: 'A camada que gruda na mesa. Se ela falhar, a peça toda falha.' },
  { t: 'Suporte', d: 'Estrutura temporária impressa embaixo dos balanços e removida depois.' },
  { t: 'STL / 3MF', d: 'Formatos de arquivo 3D. O STL guarda só a forma; o 3MF guarda forma e configurações.' },
  { t: 'Texto em relevo', d: 'Letras que saltam da superfície da peça. No fatiador, dá para criar sem programa de modelagem.' },
];

export const ICONES_TAG = [
  { id: 'glifo', nome: 'Glifo marajoara' },
  { id: 'canoa', nome: 'Canoa' },
  { id: 'robo', nome: 'Robô' },
  { id: 'engrenagem', nome: 'Engrenagem' },
] as const;
export type IconeTag = (typeof ICONES_TAG)[number]['id'];

export const CORES_PLA = [
  { nome: 'Laranja Maker', hex: '#FF6B35' },
  { nome: 'Verde IFPA', hex: '#1E8E3E' },
  { nome: 'Azul', hex: '#0088CC' },
  { nome: 'Vermelho', hex: '#DC2626' },
];
