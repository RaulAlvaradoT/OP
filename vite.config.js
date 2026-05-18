import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      filename: 'sw.js',
      strategies: 'generateSW',
      workbox: {
        // Asegurar que el nuevo SW toma el control inmediatamente (necesario en Android PWA)
        skipWaiting: true,
        clientsClaim: true,
        // Precache todos los assets del bundle
        // Los iconos se excluyen del glob porque ya los agrega el plugin
        // a través del manifest (evita entradas duplicadas en el precache)
        globPatterns: ['**/*.{js,css,html,ico,webp,woff2}'],
        globIgnores: ['Portadas/**', 'icons/**'],
        navigateFallback: '/index.html',
        // No interceptar rutas de API ni de R2 con navigate fallback
        navigateFallbackDenylist: [/^\/api\//, /^https:\/\/pub-/],
        runtimeCaching: [
          // ── Google Fonts ─────────────────────────────────────────
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // ── Portadas R2 (Cloudflare) ──────────────────────────────
          // Las portadas están en https://pub-*.r2.dev/ – CacheFirst
          {
            urlPattern: /^https:\/\/pub-[0-9a-f]+\.r2\.dev\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'r2-portadas',
              expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // ── API Catálogo – NetworkFirst (funciona offline si fue cargado antes)
          {
            urlPattern: /\/api\/catalogo/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-catalogo',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 1, maxAgeSeconds: 60 * 60 * 24 },
              cacheableResponse: { statuses: [200] },
            },
          },
          // ── API Progreso – NetworkFirst
          {
            urlPattern: /\/api\/progreso/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-progreso',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 1, maxAgeSeconds: 60 * 60 * 24 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
      manifest: {
        name: 'One Pace',
        short_name: 'OnePace',
        description: 'Visualiza One Piece sin relleno, editado por el equipo de One Pace',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#0f0f0f',
        theme_color: '#0f0f0f',
        orientation: 'portrait-primary',
        lang: 'es',
        categories: ['entertainment'],
        icons: [
          // 192×192 – requerido por Chrome Android para el criterio de instalación
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          // 512×512 – requerido por Chrome Android para la splash screen
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          // 1024×1024 para navegadores de escritorio / iOS
          {
            src: '/icons/LOGO.png',
            sizes: '1024x1024',
            type: 'image/png',
            purpose: 'any',
          },
          // SVG vectorial para navegadores modernos
          {
            src: '/icons/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
    // Proxy /api → Express (puerto 3000) en desarrollo
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
