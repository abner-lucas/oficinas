import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Inicio } from './pages/Inicio';

// Cada oficina vive em src/oficinas/<slug>/ e é baixada só quando aberta
const Apresentacao3D = lazy(() => import('./oficinas/impressao-3d/Apresentacao').then((m) => ({ default: m.Apresentacao })));
const Fatiador = lazy(() => import('./oficinas/impressao-3d/Fatiador'));
const Modelagem = lazy(() => import('./oficinas/impressao-3d/Modelagem'));
const Modelos = lazy(() => import('./oficinas/impressao-3d/Modelos'));
const Apoio = lazy(() => import('./oficinas/impressao-3d/Apoio'));

const Carregando: React.FC = () => (
  <div className="flex min-h-[80vh] items-center justify-center" role="status">
    <span aria-hidden="true" className="glifo h-8 w-8 text-wb-orange" />
    <span className="sr-only">Carregando página…</span>
  </div>
);

const NaoEncontrada: React.FC = () => (
  <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-start justify-center px-5 pt-24">
    <p className="rotulo"><span className="glifo text-wb-orange" aria-hidden="true" />erro 404</p>
    <h1 className="mt-4 text-4xl font-extrabold tracking-tight">Essa página não saiu da impressora.</h1>
    <Link to="/" className="wb-btn wb-btn-dark mt-8 px-5">Ver todas as oficinas</Link>
  </div>
);

export const App: React.FC = () => (
  <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
    <div className="flex min-h-screen flex-col text-wb-ink">
      <Navbar />
      <main id="conteudo" className="flex-1">
        <Suspense fallback={<Carregando />}>
          <Routes>
            <Route path="/" element={<Inicio />} />
            <Route path="/impressao-3d" element={<Apresentacao3D />} />
            <Route path="/impressao-3d/fatiador" element={<Fatiador />} />
            <Route path="/impressao-3d/modelagem" element={<Modelagem />} />
            <Route path="/impressao-3d/modelos" element={<Modelos />} />
            <Route path="/impressao-3d/apoio" element={<Apoio />} />
            <Route path="*" element={<NaoEncontrada />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </div>
  </BrowserRouter>
);
