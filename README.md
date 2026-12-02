# Oficinas · Prof. Ábner Lucas

Portal das oficinas práticas ministradas pelo Prof. Ábner Lucas no IFPA Campus Breves. Cada oficina tem página própria, simuladores e material de apoio para praticar antes e continuar depois.

Site: https://abner-lucas.github.io/oficinas/

## Oficinas

| Oficina | Rotas |
|---|---|
| Introdução à Impressão 3D | `/impressao-3d` · `/fatiador` · `/modelagem` · `/modelos` · `/apoio` |

## Estrutura

```
src/
  data/site.ts            # professor, contato e catálogo de oficinas
  data/siglas.ts          # siglas: marcação clicável no texto + glossário
  components/             # visual compartilhado (Marca, Navbar, Footer, ui, motion)
  pages/Inicio.tsx        # página inicial com o catálogo
  oficinas/
    impressao-3d/         # uma pasta por oficina
      dados.ts            # textos, links, listas
      Apresentacao.tsx …  # páginas da oficina
      componentes/        # ilustrações e réplica do ElegooSlicer (three.js)
      lib/                # fatiamento, calculadora do rolo, gerador de .3MF (com testes)
```

### Nova oficina
1. Crie `src/oficinas/<slug>/` com as páginas.
2. Adicione as rotas em `src/App.tsx`.
3. Adicione um item em `OFICINAS` (`src/data/site.ts`): ele aparece no catálogo, no menu e no rodapé.

## Rodar
```bash
npm install
npm run dev     # http://localhost:5174
npm test
npm run build
```
Push na `main` publica no GitHub Pages (`.github/workflows/deploy.yml`).
