import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serve o site em /oficinas/; local roda na raiz.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/oficinas/' : '/',
  plugins: [react()],
  server: { port: 5174, host: true },
  build: { chunkSizeWarningLimit: 700 }, // three.js fica só no chunk do fatiador
}));
