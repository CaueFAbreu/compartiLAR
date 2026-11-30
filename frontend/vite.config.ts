import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// /api/* é encaminhado para a API (backend em http://localhost:3333), sem precisar de CORS no navegador.
const proxy = {
  '/api': {
    target: process.env.API_URL ?? 'http://localhost:3333',
    changeOrigin: true,
    rewrite: (caminho: string) => caminho.replace(/^\/api/, ''),
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, proxy },
  preview: { port: 4173, proxy },
});
