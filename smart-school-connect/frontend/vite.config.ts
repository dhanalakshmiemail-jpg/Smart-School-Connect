import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // In local development, /api is forwarded to the Express server so cookies stay same-origin.
    proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: false } },
  },
});
