import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Service worker próprio (src/sw.js) para poder receber avisos (push)
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      injectRegister: null, // o registro é feito em src/main.jsx (com atualização automática)
      includeAssets: ['favicon-32.png', 'favicon-48.png', 'apple-touch-icon.png', 'badge-96.png'],
      injectManifest: { maximumFileSizeToCacheInBytes: 3 * 1024 * 1024 },
      manifest: {
        name: 'TÁ JUNTO',
        short_name: 'Tá Junto',
        description: 'Conexões que fazem acontecer. Encontre profissionais perto de você.',
        lang: 'pt-BR',
        theme_color: '#302B78',
        background_color: '#2A265E',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      }
    })
  ]
})
