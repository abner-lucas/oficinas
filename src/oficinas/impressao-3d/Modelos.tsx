import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, Search } from 'lucide-react';
import { CabecalhoPagina, ProximaPagina, TituloSecao } from '../../components/ui';
import { Cascata, CascataItem, Revelar, SecaoViva } from '../../components/motion';
import { CHECKLIST, REPOSITORIOS, TERMOS } from './dados';
import { ComSiglas } from '../../components/Sigla';

const MONO = "'JetBrains Mono Variable', ui-monospace, monospace";

export default function Modelos() {
  const [busca, setBusca] = useState('keychain tag');
  return (
    <>
      <CabecalhoPagina
        rotulo="Onde achar modelos"
        titulo="Milhares de peças prontas, de graça."
        texto="Quatro sites concentram a maior parte dos modelos 3D gratuitos. A busca funciona melhor em inglês: use o dicionário abaixo e passe o modelo pelo checklist antes de baixar."
        lateral={<CartaoModelo />}
      />

      <SecaoViva aria-labelledby="t-repos" className="px-4 py-16 sm:px-8">
        <div className="mx-auto max-w-[1240px]">
          <TituloSecao id="t-repos" rotulo="Os quatro repositórios" titulo="Busque o mesmo termo nos quatro de uma vez." />
          <label className="mt-8 flex max-w-xl items-center gap-3 rounded-2xl border border-wb-line bg-white px-4 focus-within:border-wb-orange">
            <Search className="h-5 w-5 shrink-0 text-wb-ink-3" />
            <span className="sr-only">Termo de busca</span>
            <input value={busca} onChange={(e) => setBusca(e.target.value)} className="h-14 w-full bg-transparent font-key text-[16px] outline-none" />
          </label>
          <Cascata className="mt-6 grid gap-4 md:grid-cols-2">
            {REPOSITORIOS.map((r) => (
              <CascataItem key={r.nome} className="wb-panel flex flex-col overflow-hidden">
                <div className="flex items-center gap-3 border-b border-wb-line px-6 py-4">
                  <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl text-[18px] font-extrabold text-white" style={{ background: r.cor }}>{r.nome[0]}</span>
                  <span className="min-w-0">
                    <span className="block text-[20px] font-extrabold">{r.nome}</span>
                    <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-key text-[12.5px] text-wb-ink-3 hover:text-wb-ink">{r.url.replace('https://', '')}</a>
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-[15.5px] font-semibold"><ComSiglas>{r.forte}</ComSiglas></p>
                  <ul className="mt-3 flex-1 space-y-2 text-[14.5px] text-wb-ink-2">
                    {r.dicas.map((d) => (
                      <li key={d} className="flex gap-2"><span className="glifo mt-1 h-2.5 w-2.5" style={{ color: r.cor }} aria-hidden="true" /><span><ComSiglas>{d}</ComSiglas></span></li>
                    ))}
                  </ul>
                  <a href={r.busca(busca || 'keychain')} target="_blank" rel="noopener noreferrer" className="wb-btn wb-btn-dark mt-5 h-11 px-4 text-[14.5px]">
                    Buscar “{busca || 'keychain'}” no {r.nome} <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>
              </CascataItem>
            ))}
          </Cascata>
        </div>
      </SecaoViva>

      <Dicionario aoUsar={setBusca} />
      <Checklist />
      <ProximaPagina atual="/impressao-3d/modelos" />
    </>
  );
}

/** Página de modelo ilustrada: o que olhar antes de baixar */
const CartaoModelo: React.FC = () => (
  <div className="wb-grid-bg rounded-[26px] border border-wb-line p-5">
    <svg viewBox="0 0 380 260" className="w-full" role="img" aria-label="Página de um modelo 3D com fotos de quem imprimiu, tamanho e botão de baixar destacados">
      <rect x="10" y="10" width="360" height="240" rx="14" fill="#fff" stroke="#E2DFD7" />
      <rect x="26" y="26" width="170" height="130" rx="8" fill="#1d2120" />
      <rect x="66" y="80" width="90" height="34" rx="12" fill="#FF6B35" />
      <rect x="66" y="88" width="90" height="34" rx="12" fill="#000" opacity="0.25" />
      <circle cx="80" cy="97" r="6" fill="#1d2120" />
      <text x="118" y="103" textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff">NOME</text>
      <rect x="212" y="28" width="140" height="12" rx="4" fill="#141816" />
      <rect x="212" y="48" width="100" height="8" rx="3" fill="#E2DFD7" />
      {/* Makes */}
      <g>
        {[0, 1, 2].map((i) => <rect key={i} x={212 + i * 46} y="70" width="40" height="40" rx="6" fill={['#1E8E3E', '#0088CC', '#EAB308'][i]} opacity="0.85" />)}
        <text x="212" y="126" fontSize="10" fontFamily={MONO} fill="#3F4743">128 makes ✓</text>
      </g>
      <text x="212" y="148" fontSize="10" fontFamily={MONO} fill="#3F4743">50 × 22 × 3 mm ✓</text>
      <rect x="26" y="170" width="170" height="10" rx="3" fill="#E2DFD7" />
      <rect x="26" y="188" width="130" height="10" rx="3" fill="#E2DFD7" />
      <rect x="212" y="196" width="140" height="36" rx="8" fill="#141816" />
      <text x="282" y="219" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">Baixar .STL</text>
      {/* marcações */}
      <circle cx="282" cy="90" r="34" fill="none" stroke="#FF6B35" strokeWidth="2.5" strokeDasharray="5 4" />
      <circle cx="111" cy="168" r="14" fill="#FF6B35" />
      <text x="111" y="173" textAnchor="middle" fontSize="13" fontWeight="800" fill="#141816">1</text>
      <circle cx="330" cy="58" r="14" fill="#FF6B35" />
      <text x="330" y="63" textAnchor="middle" fontSize="13" fontWeight="800" fill="#141816">2</text>
      <circle cx="350" cy="148" r="14" fill="#FF6B35" />
      <text x="350" y="153" textAnchor="middle" fontSize="13" fontWeight="800" fill="#141816">3</text>
    </svg>
    <p className="mt-3 text-[13.5px] text-wb-ink-2"><b>1</b> base plana · <b>2</b> fotos de quem imprimiu · <b>3</b> tamanho em mm</p>
  </div>
);

const Dicionario: React.FC<{ aoUsar: (t: string) => void }> = ({ aoUsar }) => {
  const [copiado, setCopiado] = useState('');
  const copiar = async (t: string) => {
    try {
      await navigator.clipboard.writeText(t);
      setCopiado(t);
      setTimeout(() => setCopiado(''), 1600);
    } catch {
      setCopiado('');
    }
  };
  return (
    <SecaoViva aria-labelledby="t-dic" className="px-3 py-3">
      <div className="quadro rounded-[28px] px-4 py-20 text-white sm:px-8">
        <div className="mx-auto max-w-[1240px]">
          <p className="rotulo !text-white/75"><span className="glifo text-wb-orange" aria-hidden="true" />Dicionário de busca</p>
          <h2 id="t-dic" className="mt-4 max-w-3xl text-[clamp(1.9rem,4vw,3rem)] font-extrabold leading-[1.04] tracking-[-0.03em]">Pense em português, busque em inglês.</h2>
          <Cascata as="ul" className="mt-10 grid grid-cols-1 gap-2 md:grid-cols-2">
            {TERMOS.map((t) => (
              <CascataItem as="li" key={t.en} className="flex min-w-0 items-center gap-2 sm:gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3 pl-5">
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] text-white/70">{t.pt}</span>
                  <span className="block truncate font-key text-[16px] font-bold">{t.en}</span>
                </span>
                <button type="button" onClick={() => aoUsar(t.en)} className="hidden h-10 rounded-lg px-3 text-[13px] font-semibold text-white/80 hover:bg-white/10 sm:block" aria-label={`Usar ${t.en} na busca dos repositórios`}>
                  Buscar
                </button>
                <button type="button" onClick={() => copiar(t.en)} className="tema-claro inline-flex h-10 items-center gap-1.5 rounded-lg bg-white px-3 text-[13px] font-bold text-wb-ink" aria-label={`Copiar ${t.en}`}>
                  {copiado === t.en ? <Check className="h-4 w-4 text-wb-green" /> : <Copy className="h-4 w-4" />}
                  {copiado === t.en ? 'Copiado' : 'Copiar'}
                </button>
              </CascataItem>
            ))}
          </Cascata>
          <p className="sr-only" aria-live="polite">{copiado ? `${copiado} copiado` : ''}</p>
        </div>
      </div>
    </SecaoViva>
  );
};

const CHAVE = 'oficina3d:checklist';

const Checklist: React.FC = () => {
  const [marcados, setMarcados] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(CHAVE) ?? '[]');
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(marcados));
    } catch {
      /* navegação privada: segue sem salvar */
    }
  }, [marcados]);
  const n = marcados.length, total = CHECKLIST.length;
  const veredito = n === total ? 'Pode baixar e fatiar.' : n >= total - 2 ? 'Quase lá: confira o que falta.' : 'Procure outro modelo ou peça ajuda na bancada.';
  return (
    <SecaoViva aria-labelledby="t-check" className="px-4 py-20 sm:px-8">
      <div className="mx-auto grid max-w-[1240px] gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <TituloSecao id="t-check" rotulo="Checklist do iniciante" titulo="Esse modelo serve para quem está começando?" texto="Abra a página do modelo e marque o que ele cumpre. As marcações ficam salvas neste navegador." cor="var(--wb-green)" />
          <Revelar className="mt-8 rounded-2xl bg-wb-bench p-6">
            <p className="font-key text-[44px] font-bold leading-none">{n}/{total}</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-wb-line">
              <div className="h-full rounded-full bg-wb-green transition-[width] duration-500" style={{ width: `${(n / total) * 100}%` }} />
            </div>
            <p className="mt-3 text-[16px] font-semibold" aria-live="polite">{veredito}</p>
            <button type="button" onClick={() => setMarcados([])} className="mt-3 text-[13.5px] font-semibold underline underline-offset-4">Limpar para avaliar outro</button>
          </Revelar>
        </div>
        <Cascata as="ul" className="grid gap-2">
          {CHECKLIST.map((c) => {
            const on = marcados.includes(c.id);
            return (
              <CascataItem as="li" key={c.id}>
                <label className={`flex cursor-pointer gap-4 rounded-2xl border p-4 transition-colors focus-within:ring-2 focus-within:ring-wb-orange ${on ? 'border-wb-green bg-white' : 'border-wb-line bg-white hover:border-wb-ink-3'}`}>
                  <input type="checkbox" className="sr-only" checked={on} onChange={() => setMarcados(on ? marcados.filter((x) => x !== c.id) : [...marcados, c.id])} />
                  <span aria-hidden="true" className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 ${on ? 'border-wb-green bg-wb-green text-white' : 'border-wb-ink-3'}`}>
                    {on && <Check className="h-4 w-4" strokeWidth={3} />}
                  </span>
                  <span>
                    <span className="block text-[16px] font-bold"><ComSiglas>{c.texto}</ComSiglas></span>
                    <span className="block text-[14px] text-wb-ink-2"><ComSiglas>{c.porque}</ComSiglas></span>
                  </span>
                </label>
              </CascataItem>
            );
          })}
        </Cascata>
      </div>
    </SecaoViva>
  );
};
