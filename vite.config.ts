import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function spaAdminFallbackPlugin() {
  return {
    name: 'spa-admin-fallback',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const indexHtml = path.join(distDir, 'index.html');
      const adminDir = path.join(distDir, 'admin');
      if (fs.existsSync(indexHtml)) {
        fs.mkdirSync(adminDir, { recursive: true });
        fs.copyFileSync(indexHtml, path.join(adminDir, 'index.html'));
      }
    },
  };
}

export default defineConfig({
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
  plugins: [react(), tailwindcss(), spaAdminFallbackPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
});
