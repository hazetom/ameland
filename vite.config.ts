import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { vast } from './vite.eigen'

// Er is ook een versie in een los bestand: zie vite.deel.config.ts
export default defineConfig(({ command }) => ({
  define: vast(command === 'serve'),
  // De app staat op https://hazetom.github.io/ameland/
  base: '/ameland/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2}'] },
      manifest: {
        name: 'Caravan Ameland',
        short_name: 'Caravan',
        description: 'De caravan op Ameland boeken',
        lang: 'nl',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FFFFFF',
        theme_color: '#2D6476',
        icons: [
          { src: 'icoon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icoon-512.png', sizes: '512x512', type: 'image/png' },
          // Android knipt dit icoon rond, dus alles staat daarin dichter bij het midden.
          { src: 'icoon-rond-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
}))
