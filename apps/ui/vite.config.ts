import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { localRunner } from './local-runner.ts';
import pkg from './package.json' with { type: 'json' };

// https://vite.dev/config/
export default defineConfig({
  server: {
    proxy: {
      '/api-tester': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-tester/, ''),
      },
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },

  devtools: {
    apply: 'serve',
  },
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss(), localRunner()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  base: './',
  define: {
    APP_VERSION: JSON.stringify(pkg.version),
  },
});
