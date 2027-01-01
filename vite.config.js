import { defineConfig } from 'vite';
export default defineConfig({ base: './', build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900, modulePreload: { polyfill: false }, rollupOptions: { input: { es: 'index.html', en: 'en/index.html' } } } });
