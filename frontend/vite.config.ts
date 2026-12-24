import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

// Dev rejim: frontend http://localhost:5173 da, /api so'rovlari backend'ga (standart 8080-port) yo'naltiriladi.
// Backend boshqa portda bo'lsa: BACKEND_URL=http://localhost:3000 npm run dev:frontend
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // @/… — src/ papkasidan boshlanadigan yo'l (fayllar ko'chirilsa ham import buzilmaydi)
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5173,
    proxy: { '/api': process.env.BACKEND_URL || 'http://localhost:8080' },
  },
  // Hozircha barcha eski sahifalar bitta paketda (avval ham shunday yuklanardi); React'ga o'tgach bo'linadi
  build: { outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 1000 },
});
