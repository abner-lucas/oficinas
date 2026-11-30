import React, { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';

const escuroAgora = () =>
  document.documentElement.dataset.theme
    ? document.documentElement.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;

/** Alterna claro/escuro; a escolha fica salva e a troca abre em círculo a partir do botão */
export const BotaoTema: React.FC = () => {
  const [escuro, setEscuro] = useState(escuroAgora);

  // Sem escolha salva, acompanha a mudança do sistema
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const on = () => !document.documentElement.dataset.theme && setEscuro(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const alternar = (e: React.MouseEvent) => {
    const novo = !escuro;
    const aplicar = () => {
      document.documentElement.dataset.theme = novo ? 'dark' : 'light';
      try {
        localStorage.setItem('tema', novo ? 'dark' : 'light');
      } catch {
        /* navegação privada: vale só nesta visita */
      }
      flushSync(() => setEscuro(novo));
    };
    const vt = (document as Document & { startViewTransition?: (f: () => void) => { ready: Promise<void> } }).startViewTransition;
    if (!vt || matchMedia('(prefers-reduced-motion: reduce)').matches) return aplicar();
    const { clientX: x, clientY: y } = e;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    vt.call(document, aplicar).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 550, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    });
  };

  return (
    <button
      type="button"
      onClick={alternar}
      aria-pressed={escuro}
      aria-label={escuro ? 'Mudar para o tema claro' : 'Mudar para o tema escuro'}
      title={escuro ? 'Tema claro' : 'Tema escuro'}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] border-[1.5px] border-wb-ink bg-white transition-transform duration-300 hover:-rotate-12"
    >
      {escuro ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
};
