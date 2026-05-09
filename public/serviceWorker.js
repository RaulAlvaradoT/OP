/**
 * serviceWorker.js – Service Worker de One Pace Moderno
 *
 * Estrategia:
 *  - API (/api/*)           → Network Only (sin caché, datos siempre frescos)
 *  - Recursos externos      → Network First con fallback a caché
 *  - Shell de la app (HTML/JS/CSS/iconos) → Cache First para carga instantánea
 *
 * El objetivo es cachear solo el "shell" de la app para una carga rápida,
 * NO el contenido de video (que vive en Pixeldrain).
 */

const CACHE_VERSION = 'v1';
const CACHE_NAME = `onepace-${CACHE_VERSION}`;

// Recursos del shell de la app que se cachean durante la instalación
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon.svg',
];

// ─── Install: pre-cachear el shell ────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// ─── Activate: limpiar cachés antiguas ────────────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// ─── Fetch: estrategia por tipo de recurso ────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Solo interceptar peticiones GET
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // 1. Llamadas a la API → Network Only (nunca cachear respuestas de la API)
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(request));
    return;
  }

  // 2. Recursos de dominios externos (Google Fonts, Pixeldrain, etc.)
  //    → Network First, sin cachear (para no ocupar espacio con fonts grandes)
  if (url.origin !== self.location.origin) {
    event.respondWith(
      fetch(request).catch(() => caches.match(request))
    );
    return;
  }

  // 3. Shell y assets estáticos → Cache First
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      // No está en caché: obtener de red y guardar
      return fetch(request).then((response) => {
        // Cachear solo respuestas válidas del mismo origen
        if (
          response &&
          response.status === 200 &&
          response.type === 'basic'
        ) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      });
    })
  );
});
