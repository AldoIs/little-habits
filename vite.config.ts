import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf-8'));

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_COMMIT__: JSON.stringify(process.env.GITHUB_SHA || 'local-dev'),
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'charts-vendor': ['recharts'],
          'storage-vendor': ['dexie', '@noble/ed25519'],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Controlled activation: never skipWaiting automatically without user confirmation
      registerType: 'prompt',
      includeAssets: ['favicon.ico', 'icons/*.png', 'sprites/**/*.png'],
      manifest: {
        name: 'Little Habits',
        short_name: 'LittleHabits',
        description: 'Pequeños pasos, grandes cambios. Seguimiento de hábitos local-first con mascota virtual pixel art.',
        theme_color: '#FFF1D6',
        background_color: '#FFF1D6',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json,woff2}'],
        // Do NOT call skipWaiting() automatically; wait for SKIP_WAITING message from Update Manager
        skipWaiting: false,
        clientsClaim: false,
        cleanupOutdatedCaches: true,
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            urlPattern: /\/update-manifest\.json$/,
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
});
