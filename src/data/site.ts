/**
 * Dados do portal: quem ministra, onde acontece e o catálogo de oficinas.
 * Para lançar uma nova oficina: crie src/oficinas/<slug>/, adicione as rotas em App.tsx e um item em OFICINAS.
 */
const BASE = import.meta.env.BASE_URL;
export const midia = (caminho: string) => `${BASE}${caminho.replace(/^\//, '')}`;

export const SITE = {
  nome: 'Oficinas',
  professor: 'Prof. Abner Lucas',
  instituicao: 'IFPA Campus Breves',
  cidade: 'Breves, Marajó (PA)',
  // E-mail de contato exibido no portal. Troque aqui se quiser outro endereço.
  email: 'makermarajo@ifpa.edu.br',
  local: 'Laboratório IFPA MAKER Marajó',
  localSite: 'https://makermarajo.com',
};

export type OficinaResumo = {
  slug: string;
  titulo: string;
  subtitulo: string;
  resumo: string;
  cor: string; // cor de destaque da oficina
  duracao: string;
  publico: string;
  leva: string;
  paginas: { to: string; rotulo: string; curto: string }[];
};

export const OFICINAS: OficinaResumo[] = [
  {
    slug: 'impressao-3d',
    titulo: 'Introdução à Impressão 3D',
    subtitulo: 'Do modelo pronto à peça na mão',
    resumo:
      'Buscar modelos prontos, conferir medidas, preparar e personalizar no fatiador e imprimir. Sem precisar modelar do zero.',
    cor: '#FF5A36',
    duracao: '≈ 2 h',
    publico: 'Estudantes, servidores e comunidade',
    leva: 'Chaveiro com o seu nome',
    paginas: [
      { to: '/impressao-3d/fatiador', rotulo: 'Simulador de fatiador', curto: 'Fatiador' },
      { to: '/impressao-3d/modelagem', rotulo: 'Modelagem 3D', curto: 'Modelagem' },
      { to: '/impressao-3d/modelos', rotulo: 'Onde achar modelos', curto: 'Modelos' },
      { to: '/impressao-3d/apoio', rotulo: 'Material de apoio', curto: 'Apoio' },
    ],
  },
];
