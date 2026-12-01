import React, { useMemo, useState } from 'react';
import { Printer, Search } from 'lucide-react';
import { CabecalhoPagina, ProximaPagina, TituloSecao } from '../../components/ui';
import { Cascata, CascataItem, SecaoViva } from '../../components/motion';
import { CONTATO, ETAPAS, GLOSSARIO, REPOSITORIOS } from './dados';
import { ComSiglas, Sigla } from '../../components/Sigla';
import { SIGLAS } from '../../data/siglas';

const PARAMETROS = [
  ['Bico', '0,4 mm · ~210 °C (PLA)'],
  ['Mesa PEI', '~60 °C'],
  ['Filamento', 'PLA 1,75 mm'],
  ['Impressora', 'Elegoo Centauri Carbon 0.4 nozzle'],
  ['Processo', '0.20mm Standard'],
  ['Perímetros', '2 (topo 5 · base 3)'],
  ['Preenchimento', '15% Zigue-Zague'],
  ['Suporte', 'desligado (limite 30°)'],
];

const PRIMEIRA_CAMADA = [
  'Linhas achatadas e coladas umas nas outras: ótimo.',
  'Linhas redondas soltando da mesa: bico alto ou mesa suja (limpe com álcool isopropílico).',
  'Linhas transparentes ou riscando a mesa: bico baixo demais.',
  'Cantos levantando: falta de aderência; use borda (brim) ou limpe a mesa.',
];

export default function Apoio() {
  const [filtro, setFiltro] = useState('');
  const lista = useMemo(() => {
    const f = filtro.trim().toLowerCase();
    return f ? GLOSSARIO.filter((g) => (g.t + g.d).toLowerCase().includes(f)) : GLOSSARIO;
  }, [filtro]);
  const siglas = useMemo(() => {
    const f = filtro.trim().toLowerCase();
    return f ? SIGLAS.filter((s) => (s.sigla + s.extenso + s.explica).toLowerCase().includes(f)) : SIGLAS;
  }, [filtro]);

  return (
    <>
      <div className="no-print">
        <CabecalhoPagina
          rotulo="Material de apoio"
          titulo="Resumo de bancada e glossário."
          texto={
            <>
              Uma folha <Sigla s="A4" /> para imprimir e deixar ao lado da impressora, com os passos, os ajustes padrão e o que observar na primeira camada.
              <button type="button" onClick={() => print()} className="wb-btn wb-btn-dark mt-6 flex h-12 px-5">
                <Printer className="h-4 w-4" /> Imprimir resumo A4
              </button>
            </>
          }
          cor="var(--wb-purple)"
        />
      </div>

      {/* Folha A4: aparece na tela como cartão e sai limpa na impressão */}
      <section aria-labelledby="t-resumo" className="px-4 pb-10 sm:px-8">
        <article className="tema-claro mx-auto max-w-[860px] rounded-[16px] border-[1.5px] border-wb-ink bg-white p-6 text-wb-ink shadow-[6px_6px_0_var(--wb-ink)] sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0">
          <header className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-wb-ink pb-4">
            <div>
              <p className="text-[12px] font-bold tracking-wide text-wb-ink-2">OFICINAS · PROF. ABNER LUCAS — IFPA CAMPUS BREVES</p>
              <h2 id="t-resumo" className="mt-1 text-[26px] font-extrabold leading-tight tracking-tight">Introdução à Impressão 3D</h2>
            </div>
            <p className="font-key text-[12px] text-wb-ink-2">{CONTATO.email}<br />{CONTATO.lab}</p>
          </header>

          <h3 className="mt-6 text-[15px] font-extrabold">O caminho da peça</h3>
          <ol className="mt-2 grid gap-2 sm:grid-cols-2 print:grid-cols-2">
            {ETAPAS.map((e) => (
              <li key={e.n} className="sem-quebra rounded-lg border border-wb-line p-3">
                <p className="font-key text-[11px] font-bold text-wb-ink-3">{e.n}</p>
                <p className="text-[14.5px] font-bold">{e.titulo}</p>
                <p className="text-[13px] leading-snug text-wb-ink-2"><ComSiglas>{e.resumo}</ComSiglas></p>
              </li>
            ))}
          </ol>

          <div className="mt-6 grid gap-6 sm:grid-cols-2 print:grid-cols-2">
            <div className="sem-quebra">
              <h3 className="text-[15px] font-extrabold">Ajustes padrão da oficina</h3>
              <table className="mt-2 w-full text-[13.5px]">
                <tbody>
                  {PARAMETROS.map(([k, v]) => (
                    <tr key={k} className="border-b border-wb-line">
                      <th scope="row" className="py-1.5 pr-3 text-left font-semibold"><ComSiglas>{k}</ComSiglas></th>
                      <td className="py-1.5 font-key"><ComSiglas>{v}</ComSiglas></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <h3 className="mt-5 text-[15px] font-extrabold">Atalhos do ElegooSlicer</h3>
              <p className="mt-1 font-key text-[13px] leading-relaxed">Ctrl+I importar · M mover · R rotacionar · S escala<br />F apoiar face à superfície · T texto<br />Botão direito → Adicionar Peça → Texto · Fatiar Mesa</p>
            </div>
            <div className="sem-quebra">
              <h3 className="text-[15px] font-extrabold">Olhe a primeira camada</h3>
              <ul className="mt-2 space-y-1.5 text-[13.5px] leading-snug">
                {PRIMEIRA_CAMADA.map((p) => (
                  <li key={p} className="flex gap-2"><span aria-hidden="true">□</span><span><ComSiglas>{p}</ComSiglas></span></li>
                ))}
              </ul>
              <h3 className="mt-5 text-[15px] font-extrabold">Onde achar modelos</h3>
              <p className="mt-1 font-key text-[13px] leading-relaxed">{REPOSITORIOS.map((r) => r.url.replace('https://', '').replace('www.', '')).join(' · ')}</p>
              <p className="mt-1 text-[13px]">Busque em inglês: <span className="font-key">keychain tag</span>, <span className="font-key">print in place</span>, <span className="font-key">no supports</span>.</p>
            </div>
          </div>

          <div className="sem-quebra mt-6 rounded-lg border-2 border-dashed border-wb-ink-3 p-4">
            <p className="text-[14px] font-extrabold">Segurança na bancada</p>
            <p className="mt-1 text-[13px] leading-snug">O bico passa de 200 °C: não toque no cabeçote. Espere a mesa esfriar antes de flexionar a chapa. Ponta da caneta 3D também é quente: use sobre a folha de proteção.</p>
          </div>
        </article>
      </section>

      <SecaoViva aria-labelledby="t-glossario" className="no-print px-4 py-20 sm:px-8">
        <div className="mx-auto max-w-[1240px]">
          <TituloSecao id="t-glossario" rotulo="Glossário" titulo="As siglas e palavras que você vai ouvir na bancada." texto="Nas páginas, toda sigla sublinhada com pontinhos mostra o significado ao passar o mouse ou tocar." cor="var(--wb-purple)" />
          <label className="mt-8 flex max-w-md items-center gap-3 rounded-2xl border border-wb-line bg-white px-4 focus-within:border-wb-orange">
            <Search className="h-5 w-5 text-wb-ink-3" />
            <span className="sr-only">Filtrar glossário</span>
            <input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Filtrar: camada, STL, suporte…" className="h-12 w-full bg-transparent outline-none" />
          </label>
          <p className="sr-only" aria-live="polite">{siglas.length} siglas e {lista.length} termos</p>

          {siglas.length > 0 && (
            <>
              <h3 id="siglas" className="mt-10 scroll-mt-24 text-[22px] font-extrabold tracking-tight">Siglas</h3>
              <Cascata as="ul" className="mt-3 grid gap-x-10 md:grid-cols-2" key={filtro ? 'sf' : 'stodas'}>
                {siglas.map((s) => (
                  <CascataItem as="li" key={s.sigla} className="flex gap-4 border-b border-wb-line py-4">
                    <span className="grid h-10 min-w-[3.75rem] shrink-0 place-items-center rounded-lg border-[1.5px] border-wb-ink bg-white px-2 font-key text-[13px] font-bold">{s.sigla}</span>
                    <span className="min-w-0">
                      <span className="block text-[16px] font-bold leading-snug">{s.extenso}</span>
                      <span className="mt-1 block text-[14.5px] leading-relaxed text-wb-ink-2">{s.explica}</span>
                    </span>
                  </CascataItem>
                ))}
              </Cascata>
            </>
          )}

          {lista.length > 0 && <h3 className="mt-12 text-[22px] font-extrabold tracking-tight">Termos</h3>}
          <Cascata as="ul" className="mt-3 grid gap-x-10 md:grid-cols-2" key={filtro ? 'f' : 'todos'}>
            {lista.map((g) => (
              <CascataItem as="li" key={g.t} className="border-b border-wb-line py-4">
                <p className="text-[17px] font-bold">{g.t}</p>
                <p className="mt-1 text-[15px] leading-relaxed text-wb-ink-2"><ComSiglas>{g.d}</ComSiglas></p>
              </CascataItem>
            ))}
          </Cascata>
          {!lista.length && !siglas.length && <p className="mt-6 text-wb-ink-3">Nenhum termo encontrado.</p>}
        </div>
      </SecaoViva>

      <ProximaPagina atual="/impressao-3d/apoio" />
    </>
  );
}
