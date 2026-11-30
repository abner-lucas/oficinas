# Oficina Prática: Introdução à Impressão 3D

Portal da oficina do **Laboratório IFPA MAKER Marajó** (IFPA Campus Breves) — do modelo pronto à peça na mão.

Site: https://abner-lucas.github.io/oficina-impressao-3d/

| Rota | Conteúdo |
|---|---|
| `/oficinas/impressao-3d` | Apresentação, roteiro, personalizador do chaveiro, bancada real, reserva |
| `/oficinas/impressao-3d/fatiador` | Simulador de fatiador (three.js): importar/STL, deitar, girar, escalar, texto em relevo, camada, paredes, preenchimento, suportes, prévia por camadas, estimativa e exportar .STL |
| `/oficinas/impressao-3d/modelagem` | Baixar × adaptar × modelar, formatos, paquímetro interativo, balanços e espessura mínima, ferramentas |
| `/oficinas/impressao-3d/modelos` | MakerWorld, Printables, Thingiverse, Thangs, dicionário de busca com copiar, checklist |
| `/oficinas/impressao-3d/apoio` | Resumo A4 para imprimir e glossário |

## Editar conteúdo
Textos, links e listas: `src/data/oficina.ts`. Fotos: `public/images/real/`.

## Rodar
```bash
npm install
npm run dev     # http://localhost:5174
npm test        # geometria e estimativa
npm run build
```
Push na `main` publica no GitHub Pages (`.github/workflows/deploy.yml`).
