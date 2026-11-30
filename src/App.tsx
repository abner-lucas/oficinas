import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Apresentacao } from './pages/Apresentacao';

const Fatiador = lazy(() => import('./pages/Fatiador'));
const Modelagem = lazy(() => import('./pages/Modelagem'));
const Modelos = lazy(() => import('./pages/Modelos'));
const Apoio = lazy(() => import('./pages/Apoio'));

const Carregando: React.FC = () => (
  <div className="flex min-h-[80vh] items-center justify-center" role="status">
    <span aria-hidden="true" className="marajo-glifo h-6 w-6 text-wb-orange" />
    <span className="sr-only">Carregando página…</span>
  </div>
);

const NaoEncontrada: React.FC = () => (
  <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-start justify-center px-5 pt-24">
    <p className="rotulo"><span className="marajo-glifo text-wb-orange" aria-hidden="true" />Página não encontrada</p>
    <h1 className="mt-4 text-4xl font-extrabold tracking-tight">Essa peça não saiu da impressora.</h1>
    <a href={import.meta.env.BASE_URL + 'oficinas/impressao-3d'} className="wb-btn wb-btn-dark mt-8 px-5">Voltar para a oficina</a>
  </div>
);

export const App: React.FC = () => (
  <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
    <div className="flex min-h-screen flex-col bg-wb-canvas text-wb-ink">
      <Navbar />
      <main id="conteudo" className="flex-1">
        <Suspense fallback={<Carregando />}>
          <Routes>
            <Route path="/" element={<Navigate to="/oficinas/impressao-3d" replace />} />
            <Route path="/oficinas/impressao-3d" element={<Apresentacao />} />
            <Route path="/oficinas/impressao-3d/fatiador" element={<Fatiador />} />
            <Route path="/oficinas/impressao-3d/modelagem" element={<Modelagem />} />
            <Route path="/oficinas/impressao-3d/modelos" element={<Modelos />} />
            <Route path="/oficinas/impressao-3d/apoio" element={<Apoio />} />
            <Route path="*" element={<NaoEncontrada />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </div>
  </BrowserRouter>
);
