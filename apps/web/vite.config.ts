import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'favicon-32x32.png'],
      manifest: {
        name: 'SpideyTracker — Live Community Reports',
        short_name: 'SpideyTracker',
        description: 'A crowd-sourced live map of temporary road conditions across India.',
        theme_color: '#07111F',
        background_color: '#07111F',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        lang: 'en',
        categories: ['navigation', 'travel', 'utilities'],
        icons: [
          // Chrome only treats an app as installable when it finds a raster
          // icon of at least 192px, and it ignores SVG here. "any" and
          // "maskable" are separate entries on purpose: a single combined
          // entry gets cropped into on Android launchers.
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: '/pwa-maskable-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
        // Every route is served by the SPA shell, but never swallow the
        // manifest or the Supabase/tile requests.
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /\.webmanifest$/],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Map tiles and glyphs: usable offline on a road the user has
            // already looked at, without ever holding a stale report.
            urlPattern: ({ url }) =>
              url.origin.includes('maptiler') ||
              url.origin.includes('openfreemap') ||
              url.origin.includes('basemaps'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'map-tiles',
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 7 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      // No service worker in dev: it intercepts navigations and bypasses the
      // request stubbing the Playwright suite relies on. Check installability
      // against a real build instead — `pnpm build && pnpm preview`.
      devOptions: { enabled: false },
    }),
  ],
  server: {
    port: 3000,
    host: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@tn-spider-tracker/shared': path.resolve(__dirname, '../../packages/shared/src'),
    },
    dedupe: ['react', 'react-dom'],
  },
});
