import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 개발 중에는 Vite 개발 서버(5173)에서 /api, /media 를 Nginx(docker compose, :80)로 프록시한다.
// Nginx 포트를 바꿨다면 VITE_BACKEND_ORIGIN=http://localhost:8080 처럼 지정.
const BACKEND = process.env.VITE_BACKEND_ORIGIN || 'http://localhost';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: BACKEND, changeOrigin: true },
      '/media': { target: BACKEND, changeOrigin: true },
    },
  },
});
